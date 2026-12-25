import express from "express";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import ScheduleEvent from "../models/scheduleEvent.js";
import GoogleCalendarConnection from "../models/googleCalendarConnection.js";
import {
  calendarClient,
  calendarOAuthClient,
  deleteGoogleScheduleEvent,
  getCalendarAuthorizationUrl,
  getCalendarAccountEmail,
  isGoogleCalendarConfigured,
  syncScheduleEvent,
} from "../utils/googleCalendar.js";
import { decryptSecret, encryptSecret } from "../utils/encryption.js";

const router = express.Router();
const OFFICES = [
  "OVPCASSS",
  "Culture and the Arts, Sports Development Unit (CASDevU)",
  "Institutional Student Programs and Services (ISPS)",
  "Student Leadership and Development Unit (SLeDevU)",
  "Student Welfare and Engagement Unit (SWEU)",
  "Medical Unit",
  "Dental Unit",
  "Dormitory",
];
const uid = (req) => req.user.id ?? req.user.userId ?? req.user._id;
const currentUser = (req) =>
  User.findById(uid(req)).select("name email office role");
const isAdmin = (user) => user?.role === "admin";

async function syncEventsToCalendar(events, calendar) {
  const results = { created: 0, updated: 0, failed: 0, failures: [] };

  for (const event of events) {
    try {
      const result = await syncScheduleEvent(event, calendar);
      event.googleEventId = result.id;
      await event.save();
      results[result.action] += 1;
    } catch (error) {
      console.error(`Google Calendar sync failed for schedule event ${event.id}:`, error.message);
      results.failed += 1;
      results.failures.push({ id: String(event._id), error: "Could not sync this event" });
    }
  }

  return {
    ok: results.failed === 0,
    synced: results.created + results.updated,
    ...results,
  };
}

const toRow = (event) => ({
  id: String(event._id),
  title: event.title,
  description: event.description,
  startTime: event.startTime,
  endTime: event.endTime,
  color: event.color,
  category: event.category,
  tags: event.tags,
  createdBy: String(event.createdBy),
  createdByName: event.createdByName,
});

const parsePayload = (body) => {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const startTime = new Date(body.startTime);
  const endTime = new Date(body.endTime);
  const color = typeof body.color === "string" ? body.color : "blue";
  const tags = Array.isArray(body.tags)
    ? [...new Set(body.tags.filter((tag) => typeof tag === "string").map((tag) => tag.trim()).filter(Boolean))]
    : [];

  if (!title || title.length > 200)
    return { error: "Title must be 1-200 characters" };
  if (description.length > 2000)
    return { error: "Description must be 2000 characters or fewer" };
  if (!category) return { error: "Choose an office" };
  if (!OFFICES.includes(category)) return { error: "Choose a listed office" };
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()))
    return { error: "Enter valid start and end dates" };
  if (endTime <= startTime)
    return { error: "End time must be later than start time" };
  if (!/^(blue|green|purple|orange|pink|red|yellow)$/.test(color))
    return { error: "Choose a valid event color" };
  if (tags.length > 10 || tags.some((tag) => tag.length > 40))
    return { error: "Use up to 10 tags, each 40 characters or fewer" };

  return { values: { title, description, category, startTime, endTime, color, tags } };
};

router.get("/", requireAuth, async (req, res) => {
  try {
    const events = await ScheduleEvent.find().sort({ startTime: 1 });
    res.json(events.map(toRow));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load schedule events" });
  }
});

router.get("/google/status", requireAuth, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: "Admin access required" });
  const connection = await GoogleCalendarConnection.findOne({ key: "primary" }).select(
    "connectedEmail connectedAt",
  );
  res.json({ connected: Boolean(connection), connection });
});

router.get("/google/connect", requireAuth, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).send("Admin access required");
  if (!isGoogleCalendarConfigured()) {
    return res.status(503).send("Google Calendar OAuth is not configured");
  }

  const nonce = randomBytes(32).toString("hex");
  res.cookie("calendar_oauth_state", nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/api/schedule/google/callback",
  });
  res.redirect(getCalendarAuthorizationUrl(nonce));
});

// Google redirects here after the admin selects an account in Google's chooser.
router.get("/google/callback", requireAuth, async (req, res) => {
  const scheduleUrl = `${process.env.CLIENT_URL}/schedule`;
  try {
    const state = req.query.state;
    const stateCookie = req.cookies?.calendar_oauth_state;
    res.clearCookie("calendar_oauth_state", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/schedule/google/callback",
    });
    if (req.query.error) throw new Error("Google account connection was cancelled");
    if (typeof state !== "string" || !stateCookie || state !== stateCookie) {
      throw new Error("Invalid OAuth state");
    }

    if (!isAdmin(req.user)) throw new Error("Admin access required");

    const auth = calendarOAuthClient();
    const { tokens } = await auth.getToken(req.query.code);
    if (!tokens.refresh_token) throw new Error("Google did not return a refresh token");
    auth.setCredentials(tokens);

    const connectedEmail = await getCalendarAccountEmail(auth);
    await GoogleCalendarConnection.findOneAndUpdate(
      { key: "primary" },
      {
        key: "primary",
        connectedEmail,
        refreshToken: encryptSecret(tokens.refresh_token),
        connectedBy: req.user._id,
        connectedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    let syncResult;
    try {
      const events = await ScheduleEvent.find().sort({ startTime: 1 });
      syncResult = await syncEventsToCalendar(events, calendarClient(tokens.refresh_token));
    } catch (error) {
      console.error("Google Calendar sync after account connection failed:", error.message);
    }

    const status = syncResult?.failed ? "partial" : syncResult ? "complete" : "failed";
    return res.redirect(`${scheduleUrl}?calendar=connected&sync=${status}`);
  } catch (error) {
    console.error("Google Calendar account connection failed:", error.message);
    return res.redirect(`${scheduleUrl}?calendar=error`);
  }
});

router.post("/sync", requireAuth, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: "Admin access required" });
  if (!isGoogleCalendarConfigured()) {
    return res.status(503).json({ error: "Google Calendar OAuth is not configured" });
  }

  try {
    const connection = await GoogleCalendarConnection.findOne({ key: "primary" }).select(
      "+refreshToken",
    );
    if (!connection) {
      return res.status(409).json({ error: "Connect a Google account before syncing" });
    }

    const events = await ScheduleEvent.find().sort({ startTime: 1 });
    const results = await syncEventsToCalendar(
      events,
      calendarClient(decryptSecret(connection.refreshToken)),
    );
    res.json({ ...results, connectedEmail: connection.connectedEmail });
  } catch (error) {
    console.error("Google Calendar sync failed:", error.message);
    res.status(500).json({ error: "Could not sync the schedule to Google Calendar" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "User account not found" });
    const parsed = parsePayload(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    if (!isAdmin(user) && parsed.values.category !== user.office?.trim())
      return res.status(403).json({ error: "You can only schedule events for your office" });

    const event = await ScheduleEvent.create({
      ...parsed.values,
      createdBy: user._id,
      createdByName: user.name || user.email,
    });
    res.status(201).json(toRow(event));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not create schedule event" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "User account not found" });
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Schedule event not found" });

    const event = await ScheduleEvent.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Schedule event not found" });
    if (!isAdmin(user) && String(event.createdBy) !== String(user._id))
      return res.status(403).json({ error: "You can only edit events you created" });

    const parsed = parsePayload(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    if (!isAdmin(user) && parsed.values.category !== user.office?.trim())
      return res.status(403).json({ error: "You can only schedule events for your office" });

    Object.assign(event, parsed.values);
    await event.save();
    res.json(toRow(event));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update schedule event" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "User account not found" });
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Schedule event not found" });

    const event = await ScheduleEvent.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Schedule event not found" });
    if (!isAdmin(user) && String(event.createdBy) !== String(user._id))
      return res.status(403).json({ error: "You can only delete events you created" });

    try {
      const connection = event.googleEventId
        ? await GoogleCalendarConnection.findOne({ key: "primary" }).select("+refreshToken")
        : null;
      if (connection) {
        await deleteGoogleScheduleEvent(event, calendarClient(decryptSecret(connection.refreshToken)));
      }
    } catch (error) {
      console.error(`Google Calendar delete failed for schedule event ${event.id}:`, error.message);
      return res.status(502).json({ error: "Could not remove the event from Google Calendar" });
    }

    await event.deleteOne();
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete schedule event" });
  }
});

export default router;
