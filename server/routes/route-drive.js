import express from "express";
import multer from "multer";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import DocumentMeta from "../models/documentMeta.js";
import Comment from "../models/comment.js";
import Request, { stateOf } from "../models/request.js";
import * as drive from "../utils/drive.js";
import { previewKind, googleTypeFor } from "../utils/preview.js";
import { decryptSecret, encryptSecret } from "../utils/encryption.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// Whatever your jwt.js puts in the token, this covers the usual names.
const uid = (req) => req.user.id ?? req.user.userId ?? req.user._id;

// Only this portal user (SHARED_OWNER_EMAIL) owns/connects the shared drive.
const isSharedOwnerEmail = (email) =>
  !!email &&
  email.toLowerCase() === process.env.SHARED_OWNER_EMAIL?.trim().toLowerCase();

const STATUSES = ["Pending", "Approved", "Rejected"];

// Look the logged-in user up fresh, so a role change takes effect immediately
// (the login token can be days old).
const currentUser = (req) =>
  User.findById(uid(req)).select(
    "name email office role picture googlePicture",
  );
const isAdmin = (user) => user?.role === "admin";

// The photo a user shows: one they uploaded, otherwise their Google photo.
const pictureOf = (u) => u?.picture || u?.googlePicture || "";

// Owner hasn't connected yet, or Google revoked/expired the token
const needsConnect = (err) =>
  err.code === "SHARED_NOT_CONNECTED" ||
  err.response?.data?.error === "invalid_grant" ||
  err.message?.includes("invalid_grant");

function sendError(res, err, message) {
  console.error(err);
  if (needsConnect(err))
    return res.status(503).json({
      error: "Shared drive is not connected",
      code: "SHARED_NOT_CONNECTED",
    });
  res.status(500).json({ error: message });
}

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const folderCache = new Map(); // shared owner id -> { root, Pending, Approved, Rejected }

// "Shared" files live in a folder in ONE designated account's Drive (the owner),
// because service accounts have no storage quota on regular Drives.
// That user must have connected their Drive in the portal at least once.
export async function sharedDrive() {
  const email = process.env.SHARED_OWNER_EMAIL?.trim();
  if (!email) throw new Error("SHARED_OWNER_EMAIL is not set in server/.env");

  // Case-insensitive exact match
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const owner = await User.findOne({
    email: new RegExp(`^${escaped}$`, "i"),
  }).select("+driveRefreshToken");

  if (!owner) throw new Error(`No portal user found with email "${email}"`);
  if (!owner.driveRefreshToken) {
    const err = new Error(
      `"${email}" found, but hasn't connected Google Drive (connect it from the Shared tab)`,
    );
    err.code = "SHARED_NOT_CONNECTED";
    throw err;
  }

  const d = drive.userDrive(decryptSecret(owner.driveRefreshToken));

  // Files live in OVPCASSS Shared / Pending | Approved | Rejected.
  // Folder ids are cached so we don't look them up on every request.
  const key = String(owner._id);
  let folders = folderCache.get(key);
  if (!folders) {
    const root = await drive.ensureUserFolder(d, "OVPCASSS Shared");
    folders = { root };
    for (const status of STATUSES) {
      folders[status] = await drive.ensureUserFolder(d, status, root);
    }
    folderCache.set(key, folders);
  }
  return { d, folders };
}

// The uploader can delete their own document; admins can delete any.
const canDeleteDoc = (meta, user) =>
  isAdmin(user) || String(meta.ownerUserId) === String(user?._id);

// Merge Drive files with our metadata -> same shape the React table uses.
async function toRows(files, scope, viewer) {
  const metas = await DocumentMeta.find({
    driveFileId: { $in: files.map((f) => f.id) },
    scope,
  });
  const byId = new Map(metas.map((m) => [m.driveFileId, m]));

  // Uploader photos are looked up now, so a changed photo shows on old rows too.
  const emails = [
    ...new Set(metas.map((m) => m.uploaderEmail).filter(Boolean)),
  ];
  const uploaders = await User.find({ email: { $in: emails } }).select(
    "email name picture googlePicture",
  );
  const pictureByEmail = new Map(uploaders.map((u) => [u.email, pictureOf(u)]));
  const nameByEmail = new Map(uploaders.map((u) => [u.email, u.name]));

  return files.map((f) => {
    const m = byId.get(f.id);
    return {
      id: f.id,
      name: f.name,
      office: m?.office ?? "Unassigned",
      uploader:
        nameByEmail.get(m?.uploaderEmail) ||
        m?.uploaderEmail ||
        f.owners?.[0]?.displayName ||
        "Unknown",
      uploaderPicture: pictureByEmail.get(m?.uploaderEmail) ?? "",
      date: fmtDate(f.modifiedTime),
      modifiedAt: f.modifiedTime,
      mimeType: f.mimeType,
      canDelete: !!m && canDeleteDoc(m, viewer),
      status: m?.status ?? "Pending",
      link: f.webViewLink,
      scope,
    };
  });
}

/* ---------- Connect the shared drive owner's Google account (OAuth) ---------- */

// Frontend calls this with the Bearer token, then does window.location = url
router.get("/connect", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(uid(req)).select("email");
    if (!isSharedOwnerEmail(user?.email))
      return res.status(403).json({
        error: "Only the shared drive owner can connect Google Drive",
      });
    const state = randomBytes(32).toString("hex");
    res.cookie("drive_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
      path: "/api/drive/callback",
    });
    res.json({ url: drive.getAuthUrl(state) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not start Google connection" });
  }
});

// Google redirects the browser here, so there is no Bearer header.
// Identity comes from the signed `state`.
router.get("/callback", requireAuth, async (req, res) => {
  try {
    const { code, state } = req.query;
    const stateCookie = req.cookies?.drive_oauth_state;
    res.clearCookie("drive_oauth_state", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/drive/callback",
    });
    if (typeof state !== "string" || !stateCookie || state !== stateCookie)
      throw new Error("Invalid OAuth state");

    const user = await User.findById(uid(req)).select("email");
    if (!isSharedOwnerEmail(user?.email))
      throw new Error("Only the shared drive owner can connect Google Drive");

    const { tokens } = await drive.oauthClient().getToken(code);
    if (!tokens.refresh_token) throw new Error("No refresh token returned");
    await User.findByIdAndUpdate(user._id, {
      driveRefreshToken: encryptSecret(tokens.refresh_token),
    });
    res.redirect(`${process.env.CLIENT_URL}/documents?drive=connected`);
  } catch (err) {
    console.error(err);
    res.redirect(`${process.env.CLIENT_URL}/documents?drive=error`);
  }
});

// Lets the UI show the Connect button only to the shared drive owner.
router.get("/status", requireAuth, async (req, res) => {
  const user = await User.findById(uid(req)).select("email");
  res.json({ isSharedOwner: isSharedOwnerEmail(user?.email) });
});

/* ---------- Listing ---------- */

router.get("/shared", requireAuth, async (req, res) => {
  try {
    const me = await currentUser(req);
    const { d, folders } = await sharedDrive();
    // Older uploads may still sit in the root folder, so list that too.
    const files = await drive.listFolder(d, Object.values(folders));
    let visibleFiles = files;
    if (!isAdmin(me)) {
      const office = me?.office?.trim();
      const metas = await DocumentMeta.find({
        scope: "shared",
        driveFileId: { $in: files.map((file) => file.id) },
        $or: [{ ownerUserId: me._id }, { office }],
      }).select("driveFileId");
      const allowedIds = new Set(metas.map((meta) => meta.driveFileId));
      visibleFiles = files.filter((file) => allowedIds.has(file.id));
    }
    res.json(await toRows(visibleFiles, "shared", me));
  } catch (err) {
    folderCache.clear(); // folders may have been removed in Drive; look them up again
    sendError(res, err, "Failed to load shared documents");
  }
});

/* ---------- Upload ---------- */

// multipart/form-data: file, and optionally requestId (office comes from the logged-in user; always goes to the shared drive)
router.post("/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file" });

    const scope = "shared";

    const user = await currentUser(req);
    // A document always belongs to the uploader's own office.
    // Any office sent by the client is ignored.
    const office = user?.office?.trim() || "Unassigned";

    const notes =
      typeof req.body.notes === "string" ? req.body.notes.trim() : "";
    if (notes.length > 1000)
      return res.status(400).json({ error: "Note is too long" });

    // Optional: this upload answers a request from an admin.
    const { requestId } = req.body;
    let request = null;
    if (requestId) {
      if (!mongoose.isValidObjectId(requestId))
        return res.status(404).json({ error: "Request not found" });
      request = await Request.findById(requestId);
      if (!request) return res.status(404).json({ error: "Request not found" });
      if (request.office !== office)
        return res
          .status(403)
          .json({ error: "This request is for another office" });
      const latest = await DocumentMeta.findOne({ requestId }).sort({
        createdAt: -1,
      });
      if (!["Waiting", "Rejected"].includes(stateOf(latest)))
        return res
          .status(409)
          .json({ error: "This request already has a document" });
    }

    const { d, folders } = await sharedDrive();

    // New uploads wait in Pending until an admin decides.
    const file = await drive.uploadFile(d, folders.Pending, req.file);

    await DocumentMeta.create({
      driveFileId: file.id,
      scope,
      ownerUserId: user._id,
      uploaderEmail: user.email,
      office,
      status: "Pending",
      requestId: request?._id ?? null,
      notes,
    });

    const [row] = await toRows([file], scope, user);
    res.status(201).json(row);
  } catch (err) {
    sendError(res, err, "Upload failed");
  }
});

/* ---------- Single document: view / review / comment / delete ---------- */
// NOTE: keep these below /shared, /status, etc. so "/:id" doesn't swallow them.

// Finds the metadata and the shared Drive client.
// Sends the error response itself and returns null when the document is missing.
async function loadDoc(req, res) {
  const meta = await DocumentMeta.findOne({
    driveFileId: req.params.id,
    scope: "shared",
  });
  if (!meta) {
    res.status(404).json({ error: "Document not found" });
    return null;
  }

  const me = await currentUser(req);
  const canView =
    isAdmin(me) ||
    String(meta.ownerUserId) === String(me?._id) ||
    meta.office === me?.office?.trim();
  if (!me || !canView) {
    res.status(404).json({ error: "Document not found" });
    return null;
  }

  const isOwner = String(meta.ownerUserId) === String(uid(req));
  const { d, folders } = await sharedDrive();
  return { meta, isOwner, d, folders };
}

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    const me = await currentUser(req);
    const file = await drive.getFile(ctx.d, ctx.meta.driveFileId);
    const [row] = await toRows([file], "shared", me);

    // If this document answers an admin's request, send the request too.
    const request = ctx.meta.requestId
      ? await Request.findById(ctx.meta.requestId).select("title note")
      : null;

    res.json({
      ...row,
      mimeType: file.mimeType,
      previewKind: previewKind(file.mimeType), // "stream" | "convert" | "none"
      reviewedBy: ctx.meta.reviewedByName || ctx.meta.reviewedByEmail || "",
      reviewedAt: ctx.meta.reviewedAt,
      notes: ctx.meta.notes ?? "",
      request: request ? { title: request.title, note: request.note } : null,
      canReview: isAdmin(me),
      canComment: isAdmin(me) || ctx.isOwner,
    });
  } catch (err) {
    sendError(res, err, "Failed to load document");
  }
});

// The file itself, for the preview pane. The browser can't send a Bearer header
// from an <iframe>, so the page fetches this with fetch() and shows a blob.
router.get("/:id/preview", requireAuth, async (req, res) => {
  try {
    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    const file = await drive.getFile(ctx.d, ctx.meta.driveFileId);
    const kind = previewKind(file.mimeType);

    res.set({
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
      "Content-Disposition": "inline",
    });

    if (kind === "stream") {
      const stream = await drive.downloadStream(ctx.d, ctx.meta.driveFileId);
      res.type(file.mimeType);
      stream.on("error", (err) => {
        console.error(err);
        res.destroy(err);
      });
      stream.pipe(res);
      return;
    }

    if (kind === "convert") {
      const pdf = await drive.convertToPdf(
        ctx.d,
        ctx.meta.driveFileId,
        googleTypeFor(file.mimeType),
      );
      res.type("application/pdf").send(pdf);
      return;
    }

    res.status(415).json({ error: "No preview for this file type" });
  } catch (err) {
    sendError(res, err, "Failed to load preview");
  }
});

// Approve / reject. Admins only. The file moves to the matching folder first;
// the status is only saved if the move worked, so Drive and the portal agree.
router.patch("/:id/status", requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status))
      return res.status(400).json({ error: "Invalid status" });

    const me = await currentUser(req);
    if (!isAdmin(me))
      return res
        .status(403)
        .json({ error: "Only admins can approve or reject documents" });

    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    await drive.moveFile(ctx.d, ctx.meta.driveFileId, ctx.folders[status]);

    ctx.meta.status = status;
    if (status === "Pending") {
      ctx.meta.reviewedByName = "";
      ctx.meta.reviewedByEmail = "";
      ctx.meta.reviewedAt = null;
    } else {
      ctx.meta.reviewedByName = me.name || "";
      ctx.meta.reviewedByEmail = me.email;
      ctx.meta.reviewedAt = new Date();
    }
    await ctx.meta.save();

    res.json({
      id: ctx.meta.driveFileId,
      status,
      reviewedBy: ctx.meta.reviewedByName || ctx.meta.reviewedByEmail || "",
      reviewedAt: ctx.meta.reviewedAt,
    });
  } catch (err) {
    sendError(res, err, "Failed to update status");
  }
});

/* ---------- Comments ---------- */

// canDelete tells the page whether to show the delete button to this viewer.
const toCommentRow = (c, viewerId) => ({
  id: String(c._id),
  authorId: String(c.authorUserId),
  name: c.authorName || c.authorEmail,
  office: c.authorOffice,
  time: c.createdAt,
  text: c.text,
  canDelete: String(c.authorUserId) === String(viewerId),
});

router.get("/:id/comments", requireAuth, async (req, res) => {
  try {
    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    const comments = await Comment.find({
      driveFileId: ctx.meta.driveFileId,
    }).sort({ createdAt: 1 });

    // Photos are looked up now (not copied into each comment), so a changed
    // photo shows on old comments too. Sent once per author, not per comment.
    const authorIds = [...new Set(comments.map((c) => String(c.authorUserId)))];
    const authors = await User.find({ _id: { $in: authorIds } }).select(
      "picture googlePicture",
    );
    const pictures = {};
    for (const a of authors) {
      const pic = pictureOf(a);
      if (pic) pictures[String(a._id)] = pic;
    }

    res.json({
      comments: comments.map((c) => toCommentRow(c, uid(req))),
      pictures, // authorId -> photo (authors without a photo are left out)
    });
  } catch (err) {
    sendError(res, err, "Failed to load comments");
  }
});

// Admins and the uploader can comment; everyone else can only read.
router.post("/:id/comments", requireAuth, async (req, res) => {
  try {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text || text.length > 2000)
      return res
        .status(400)
        .json({ error: "Comment must be 1–2000 characters" });

    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    const me = await currentUser(req);
    if (!isAdmin(me) && !ctx.isOwner)
      return res
        .status(403)
        .json({ error: "Only admins and the uploader can comment" });

    const comment = await Comment.create({
      driveFileId: ctx.meta.driveFileId,
      authorUserId: me._id,
      authorName: me.name || "",
      authorEmail: me.email,
      authorOffice: me.office || "",
      text,
    });
    res.status(201).json({
      ...toCommentRow(comment, uid(req)),
      picture: pictureOf(me),
    });
  } catch (err) {
    sendError(res, err, "Failed to post comment");
  }
});

// Only the person who wrote a comment can delete it.
router.delete("/:id/comments/:commentId", requireAuth, async (req, res) => {
  try {
    const comment = await Comment.findOne({
      _id: req.params.commentId,
      driveFileId: req.params.id,
    });
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    if (String(comment.authorUserId) !== String(uid(req)))
      return res
        .status(403)
        .json({ error: "You can only delete your own comments" });

    await comment.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    if (err.name === "CastError")
      return res.status(404).json({ error: "Comment not found" });
    sendError(res, err, "Failed to delete comment");
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const ctx = await loadDoc(req, res);
    if (!ctx) return;

    if (!canDeleteDoc(ctx.meta, req.user))
      return res
        .status(403)
        .json({ error: "Only the uploader or an admin can delete this" });

    try {
      await drive.deleteFile(ctx.d, ctx.meta.driveFileId);
    } catch (err) {
      // Already gone from Drive? Still clean up our record.
      if (err.code !== 404 && err.status !== 404) throw err;
    }

    await Comment.deleteMany({ driveFileId: ctx.meta.driveFileId });
    await ctx.meta.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, "Failed to delete document");
  }
});

export default router;
