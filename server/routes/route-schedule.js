import express from "express";
import mongoose from "mongoose";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import ScheduleEvent from "../models/scheduleEvent.js";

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

    await event.deleteOne();
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete schedule event" });
  }
});

export default router;
