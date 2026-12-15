import express from "express";
import multer from "multer";
import mongoose from "mongoose";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import Announcement from "../models/Announcement.js";
import * as drive from "../utils/drive.js";
import { previewKind, googleTypeFor } from "../utils/preview.js";
import { sharedDrive } from "./route-drive.js";

const router = express.Router();

const MAX_FILES = 5;
const MAX_PINNED = 3;

// Files are held in memory just long enough to be written to MongoDB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// Runs multer, but answers with JSON when it rejects the files
// (too many, or one is too big) instead of Express's default error page.
const uploadFiles = (req, res, next) =>
  upload.array("files", MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    const error =
      err.code === "LIMIT_FILE_SIZE"
        ? "Each file must be 25 MB or less"
        : `You can attach up to ${MAX_FILES} files`;
    res.status(400).json({ error });
  });

/* ---------- Files in MongoDB (GridFS) ---------- */

const bucket = () =>
  new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "announcementFiles",
  });

// Resolves with the new file's id.
const saveToDb = (file) =>
  new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(file.originalname, {
      contentType: file.mimetype,
    });
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id));
    stream.end(file.buffer);
  });

// A file that is already gone is fine.
const deleteFromDb = (fileId) =>
  bucket()
    .delete(fileId)
    .catch((err) => console.error("Could not delete file:", err.message));

const readFromDb = async (fileId) => {
  const chunks = [];
  for await (const chunk of bucket().openDownloadStream(fileId))
    chunks.push(chunk);
  return Buffer.concat(chunks);
};

/* ---------- Helpers ---------- */

const uid = (req) => req.user.id ?? req.user.userId ?? req.user._id;
const currentUser = (req) =>
  User.findById(uid(req)).select("name email office role");
const isAdmin = (user) => user?.role === "admin";

// What the current user may do with an announcement.
const rights = (a, me, req) => ({
  canPin: isAdmin(me),
  canDelete: isAdmin(me) || String(a.createdBy) === String(uid(req)),
  canEdit: isAdmin(me) || String(a.createdBy) === String(uid(req)),
});

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const toRow = (a) => ({
  id: String(a._id),
  title: a.title,
  body: a.body,
  office: a.office,
  postedBy: a.createdByName,
  date: fmtDate(a.createdAt),
  createdAt: a.createdAt,
  edited: a.edited === true,
  fileCount: a.files.length,
  pinned: a.pinned,
  pinnedBy: a.pinnedBy,
});

function sendError(res, err, message) {
  console.error(err);
  if (err.code === "SHARED_NOT_CONNECTED")
    return res.status(503).json({ error: "Shared drive is not connected" });
  res.status(500).json({ error: message });
}

/* ---------- Routes ---------- */

// Everyone logged in can read announcements.
router.get("/", requireAuth, async (req, res) => {
  try {
    const items = await Announcement.find().sort({ createdAt: -1 });
    const me = await currentUser(req);
    res.json(items.map((a) => ({ ...toRow(a), ...rights(a, me, req) })));
  } catch (err) {
    sendError(res, err, "Could not load announcements");
  }
});

// Any logged-in user can post (to be restricted once the client decides).
router.post("/", requireAuth, uploadFiles, async (req, res) => {
  const savedIds = []; // so they can be removed again if something fails
  try {
    const title =
      typeof req.body.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
    if (!title || title.length > 200)
      return res.status(400).json({ error: "Title must be 1-200 characters" });
    if (!body || body.length > 5000)
      return res.status(400).json({ error: "Body must be 1-5000 characters" });

    const me = await currentUser(req);
    if (!me)
      return res
        .status(401)
        .json({ error: "Authenticated user was not found" });

    const files = [];
    for (const f of req.files || []) {
      const fileId = await saveToDb(f);
      savedIds.push(fileId);
      files.push({ fileId, name: f.originalname, mimeType: f.mimetype });
    }

    const announcement = await Announcement.create({
      title,
      body,
      office: me.office?.trim() || "",
      createdBy: me._id,
      createdByName: me.name || me.email,
      files,
    });
    res
      .status(201)
      .json({ ...toRow(announcement), ...rights(announcement, me, req) });
  } catch (err) {
    await Promise.all(savedIds.map(deleteFromDb)); // no orphaned files
    sendError(res, err, "Could not post announcement");
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Announcement not found" });

    const me = await currentUser(req);
    res.json({
      ...toRow(a),
      files: a.files.map((f) => ({
        id: String(f.fileId),
        name: f.name,
        mimeType: f.mimeType,
      })),
      ...rights(a, me, req),
    });
  } catch (err) {
    sendError(res, err, "Could not load announcement");
  }
});

// Sends one attached file. The page fetches this with the Bearer token
// and saves or shows the result, because a plain link can't send the token.
router.get("/:id/files/:fileId", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });
    const a = await Announcement.findById(req.params.id);
    // Only files stored on this announcement are served.
    const file = a?.files.find((f) => String(f.fileId) === req.params.fileId);
    if (!file) return res.status(404).json({ error: "File not found" });

    // Sets the download name and the content type from the original file name.
    res.attachment(file.name);
    res.set("X-Content-Type-Options", "nosniff");

    const stream = bucket().openDownloadStream(file.fileId);
    stream.on("error", (err) => {
      console.error(err);
      if (res.headersSent) return res.destroy(err);
      res.removeHeader("Content-Disposition");
      res.status(404).json({ error: "File not found" });
    });
    stream.pipe(res);
  } catch (err) {
    sendError(res, err, "Could not download file");
  }
});

// A PDF copy of an Office file (Word, Excel, PowerPoint) so it can be previewed.
// The file is uploaded to Google only to be converted, and that temporary copy is
// deleted right away. The original stays in MongoDB and nothing stays in Drive.
router.get("/:id/files/:fileId/preview", requireAuth, async (req, res) => {
  let d;
  let tempId;
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });
    const a = await Announcement.findById(req.params.id);
    const file = a?.files.find((f) => String(f.fileId) === req.params.fileId);
    if (!file) return res.status(404).json({ error: "File not found" });

    if (previewKind(file.mimeType) !== "convert")
      return res.status(415).json({ error: "No preview for this file type" });

    ({ d } = await sharedDrive());
    const uploaded = await drive.uploadFile(d, "root", {
      originalname: file.name,
      mimetype: file.mimeType,
      buffer: await readFromDb(file.fileId),
    });
    tempId = uploaded.id;

    const pdf = await drive.convertToPdf(
      d,
      tempId,
      googleTypeFor(file.mimeType),
    );
    res.set("X-Content-Type-Options", "nosniff");
    res.type("application/pdf").send(pdf);
  } catch (err) {
    sendError(res, err, "Could not prepare the preview");
  } finally {
    if (tempId) {
      await drive
        .deleteFile(d, tempId)
        .catch((e) => console.error("Preview cleanup failed:", e.message));
    }
  }
});

// Admin only. Pins or unpins an announcement (up to MAX_PINNED pinned at once).
router.patch("/:id/pin", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });

    const me = await currentUser(req);
    if (!isAdmin(me))
      return res
        .status(403)
        .json({ error: "Only an admin can pin announcements" });

    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Announcement not found" });

    const pinned = req.body.pinned === true;
    if (pinned && !a.pinned) {
      const count = await Announcement.countDocuments({ pinned: true });
      if (count >= MAX_PINNED)
        return res.status(400).json({
          error: `You can pin up to ${MAX_PINNED} announcements. Unpin one first.`,
        });
    }

    a.pinned = pinned;
    a.pinnedBy = pinned ? me.name || me.email : "";
    await a.save();
    res.json({ pinned: a.pinned, pinnedBy: a.pinnedBy });
  } catch (err) {
    sendError(res, err, "Could not update pin");
  }
});

// The person who posted it, or an admin. Changes the title and message only.
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Announcement not found" });

    const me = await currentUser(req);
    if (!rights(a, me, req).canEdit)
      return res
        .status(403)
        .json({ error: "Only the poster or an admin can edit this" });

    const title =
      typeof req.body.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
    if (!title || title.length > 200)
      return res.status(400).json({ error: "Title must be 1-200 characters" });
    if (!body || body.length > 5000)
      return res.status(400).json({ error: "Body must be 1-5000 characters" });

    a.set({ title, body, edited: true });
    await a.save();
    res.json({ ...toRow(a), ...rights(a, me, req) });
  } catch (err) {
    sendError(res, err, "Could not save announcement");
  }
});

// The person who posted it, or an admin.
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(404).json({ error: "Announcement not found" });
    const a = await Announcement.findById(req.params.id);
    if (!a) return res.status(404).json({ error: "Announcement not found" });

    const me = await currentUser(req);
    if (!isAdmin(me) && String(a.createdBy) !== String(uid(req)))
      return res
        .status(403)
        .json({ error: "Only the poster or an admin can delete this" });

    await Promise.all(a.files.map((f) => deleteFromDb(f.fileId)));
    await a.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, "Could not delete announcement");
  }
});

export default router;
