import express from "express";
import multer from "multer";
import jwt from "jsonwebtoken";

import { requireAuth } from "../middleware/auth.js";
import User from "../models/users.js";
import DocumentMeta from "../models/documentMeta.js";
import * as drive from "../utils/drive.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// Whatever your jwt.js puts in the token, this covers the usual names.
const uid = (req) => req.user.id ?? req.user.userId ?? req.user._id;

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

// Merge Drive files with our metadata -> same shape the React table uses.
async function toRows(files, scope) {
  const metas = await DocumentMeta.find({
    driveFileId: { $in: files.map((f) => f.id) },
    scope,
  });
  const byId = new Map(metas.map((m) => [m.driveFileId, m]));

  return files.map((f) => {
    const m = byId.get(f.id);
    return {
      id: f.id,
      name: f.name,
      office: m?.office ?? "Unassigned",
      uploader: m?.uploaderEmail || f.owners?.[0]?.displayName || "Unknown",
      date: fmtDate(f.modifiedTime),
      status: m?.status ?? "Pending",
      link: f.webViewLink,
    };
  });
}

/* ---------- Connect personal Drive (OAuth) ---------- */

// Frontend calls this with the Bearer token, then does window.location = url
router.get("/connect", requireAuth, (req, res) => {
  const state = jwt.sign({ id: uid(req) }, process.env.JWT_SECRET, {
    expiresIn: "10m",
  });
  res.json({ url: drive.getAuthUrl(state) });
});

// Google redirects the browser here, so there is no Bearer header.
// Identity comes from the signed `state`.
router.get("/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    const { id } = jwt.verify(state, process.env.JWT_SECRET);

    const { tokens } = await drive.oauthClient().getToken(code);
    if (!tokens.refresh_token) throw new Error("No refresh token returned");

    // TODO: encrypt before storing
    await User.findByIdAndUpdate(id, {
      driveRefreshToken: tokens.refresh_token,
    });
    res.redirect(`${process.env.CLIENT_URL}/documents?drive=connected`);
  } catch (err) {
    console.error(err);
    res.redirect(`${process.env.CLIENT_URL}/documents?drive=error`);
  }
});

router.get("/status", requireAuth, async (req, res) => {
  const user = await User.findById(uid(req)).select("+driveRefreshToken");
  res.json({ connected: !!user?.driveRefreshToken });
});

/* ---------- Listing ---------- */

router.get("/shared", requireAuth, async (req, res) => {
  try {
    const files = await drive.listFolder(
      drive.serviceDrive(),
      process.env.SHARED_FOLDER_ID,
    );
    res.json(await toRows(files, "shared"));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load shared documents" });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(uid(req)).select("+driveRefreshToken");
    if (!user?.driveRefreshToken)
      return res.status(403).json({ error: "Drive not connected" });

    const d = drive.userDrive(user.driveRefreshToken);
    const folderId = await drive.ensureUserFolder(d);
    const files = await drive.listFolder(d, folderId);
    res.json(await toRows(files, "mine"));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load your documents" });
  }
});

/* ---------- Upload ---------- */

// multipart/form-data: file, target ("shared" | "mine"), office
router.post("/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file" });

    const scope = req.body.target === "mine" ? "mine" : "shared";
    const office = req.body.office || "Unassigned";

    const user = await User.findById(uid(req)).select("+driveRefreshToken");
    let d, folderId;

    if (scope === "mine") {
      if (!user?.driveRefreshToken)
        return res.status(403).json({ error: "Drive not connected" });
      d = drive.userDrive(user.driveRefreshToken);
      folderId = await drive.ensureUserFolder(d);
    } else {
      d = drive.serviceDrive();
      folderId = process.env.SHARED_FOLDER_ID;
    }

    const file = await drive.uploadFile(d, folderId, req.file);

    await DocumentMeta.create({
      driveFileId: file.id,
      scope,
      ownerUserId: user._id,
      uploaderEmail: user.email,
      office,
      status: "Pending",
    });

    const [row] = await toRows([file], scope);
    res.status(201).json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed" });
  }
});

export default router;
