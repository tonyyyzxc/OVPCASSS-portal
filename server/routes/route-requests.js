import express from "express";
import mongoose from "mongoose";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import DocumentMeta from "../models/documentMeta.js";
import Request, { stateOf } from "../models/request.js";

const router = express.Router();

const uid = (req) => req.user.id ?? req.user.userId ?? req.user._id;
const currentUser = (req) =>
  User.findById(uid(req)).select("name email office role");
const isAdmin = (user) => user?.role === "admin";

// The photo a user shows: one they uploaded, otherwise their Google photo.
const pictureOf = (u) => u?.picture || u?.googlePicture || "";

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

// The account in each requested office, and the admin who made each request.
// For now an office has one account; if it has several, the first by email is used.
async function peopleFor(requests) {
  const offices = [...new Set(requests.map((r) => r.office))];
  const creatorIds = [...new Set(requests.map((r) => String(r.createdBy)))];
  const users = await User.find({
    $or: [{ office: { $in: offices } }, { _id: { $in: creatorIds } }],
  })
    .select("email office picture googlePicture")
    .sort({ email: 1 });

  const byId = new Map(users.map((u) => [String(u._id), u]));
  const byOffice = new Map();
  for (const u of users) {
    if (u.office && !byOffice.has(u.office)) byOffice.set(u.office, u);
  }
  return { byId, byOffice };
}

// latest = newest document uploaded for this request (or undefined)
const toRow = (r, latest, people) => {
  const officeUser = people.byOffice.get(r.office);
  const creator = people.byId.get(String(r.createdBy));
  return {
    id: String(r._id),
    title: r.title,
    note: r.note,
    office: r.office,
    officeEmail: officeUser?.email ?? "",
    officePicture: pictureOf(officeUser),
    requestedBy: r.createdByName,
    requestedByEmail: creator?.email ?? "",
    requestedByPicture: pictureOf(creator),
    date: fmtDate(r.createdAt),
    createdAt: r.createdAt,
    dueDate: r.dueDate ?? "",
    state: stateOf(latest), // Waiting | Submitted | Approved | Rejected
    documentId: latest?.driveFileId ?? "",
  };
};

// Admins only. Offices that real accounts belong to, with who is in each,
// for the "Request document" form.
router.get("/offices", requireAuth, async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!isAdmin(me))
      return res.status(403).json({ error: "Only admins can list offices" });

    const users = await User.find({ office: { $ne: "" } })
      .select("name email office role")
      .sort({ name: 1, email: 1 });

    const byOffice = new Map();
    for (const u of users) {
      if (!byOffice.has(u.office)) byOffice.set(u.office, []);
      byOffice.get(u.office).push({
        name: u.name || u.email,
        role: u.role,
      });
    }

    res.json(
      [...byOffice.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([office, members]) => ({
          value: office,
          label: office,
          members,
        })),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load offices" });
  }
});

// Admins only. One request is created per selected office.
router.post("/", requireAuth, async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!isAdmin(me))
      return res
        .status(403)
        .json({ error: "Only admins can request documents" });

    const title =
      typeof req.body.title === "string" ? req.body.title.trim() : "";
    const note = typeof req.body.note === "string" ? req.body.note.trim() : "";
    const offices = Array.isArray(req.body.offices)
      ? [
          ...new Set(
            req.body.offices
              .filter((o) => typeof o === "string")
              .map((o) => o.trim())
              .filter(Boolean),
          ),
        ]
      : [];

    if (!title || title.length > 200)
      return res.status(400).json({ error: "Title must be 1–200 characters" });
    if (note.length > 1000)
      return res.status(400).json({ error: "Note is too long" });
    const dueDate =
      typeof req.body.dueDate === "string" ? req.body.dueDate : "";
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate))
      return res.status(400).json({ error: "Enter a valid due date" });
    if (offices.length === 0)
      return res.status(400).json({ error: "Choose at least one office" });

    const created = await Request.insertMany(
      offices.map((office) => ({
        title,
        note,
        dueDate,
        office,
        createdBy: me._id,
        createdByName: me.name || me.email,
      })),
    );
    const people = await peopleFor(created);
    res.status(201).json(created.map((r) => toRow(r, null, people)));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create request" });
  }
});

// Admins see every request; staff only see their own office's.
router.get("/", requireAuth, async (req, res) => {
  try {
    const me = await currentUser(req);
    let filter = {};
    if (!isAdmin(me)) {
      const office = me?.office?.trim();
      if (!office) return res.json([]);
      filter = { office };
    }

    const requests = await Request.find(filter).sort({ createdAt: -1 });

    // Newest document per request (metas are sorted newest first)
    const metas = await DocumentMeta.find({
      requestId: { $in: requests.map((r) => r._id) },
    }).sort({ createdAt: -1 });
    const latestByRequest = new Map();
    for (const m of metas) {
      const key = String(m.requestId);
      if (!latestByRequest.has(key)) latestByRequest.set(key, m);
    }

    const people = await peopleFor(requests);
    res.json(
      requests.map((r) => toRow(r, latestByRequest.get(String(r._id)), people)),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load requests" });
  }
});

// Admins only. Deleting a request keeps any document already uploaded for it;
// the document just stops being linked to a request.
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!isAdmin(me))
      return res.status(403).json({ error: "Only admins can delete requests" });

    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Request not found" });

    const request = await Request.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });

    await DocumentMeta.updateMany(
      { requestId: request._id },
      { $set: { requestId: null } },
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete request" });
  }
});

export default router;
