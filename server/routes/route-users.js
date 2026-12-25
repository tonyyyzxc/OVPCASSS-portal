import express from "express";
import mongoose from "mongoose";
import User from "../models/users.js";
import { requireAuth } from "../middleware/auth.js";
import { sendInviteEmail } from "../utils/mailer.js";

const router = express.Router();

// Uploaded photo wins; otherwise fall back to the Google photo.
const pictureOf = (u) => u.picture || u.googlePicture || "";

// Admins only. Looks the user up fresh so a role change takes effect immediately.
async function requireAdmin(req, res, next) {
  try {
    const me = await User.findById(req.user.id).select("role");
    if (me?.role !== "admin") {
      return res.status(403).json({ error: "Only admins can manage users" });
    }
    next();
  } catch (err) {
    console.error("Admin check error:", err);
    res.status(500).json({ error: "Could not verify permissions" });
  }
}

const toRow = (u) => ({
  id: u._id,
  email: u.email,
  name: u.name,
  office: u.office,
  role: u.role,
  status: u.status,
  picture: pictureOf(u),
});

// GET /api/users  (list everyone)
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users.map(toRow));
  } catch (err) {
    console.error("List users error:", err);
    res.status(500).json({ error: "Could not load users" });
  }
});

// POST /api/users  (add a user; they sign in with Google using this email,
// and their name is filled in from Google on first sign-in)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const office = String(req.body.office || "").trim();
    const { role } = req.body;

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email" });
    }
    if (!office) return res.status(400).json({ error: "Office is required" });
    if (!["admin", "staff"].includes(role)) {
      return res.status(400).json({ error: "Role must be admin or staff" });
    }

    if (await User.exists({ email })) {
      return res
        .status(409)
        .json({ error: "A user with this email already exists" });
    }

    const user = await User.create({ email, office, role });

    // Send the invite after the user is saved, so a mail failure
    // never blocks the account from being created.
    let emailSent = true;
    try {
      await sendInviteEmail(user);
    } catch (mailErr) {
      console.error("Invite email failed:", mailErr);
      emailSent = false;
    }

    res.status(201).json({ ...toRow(user), emailSent });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ error: "A user with this email already exists" });
    }
    console.error("Create user error:", err);
    res.status(500).json({ error: "Could not add user" });
  }
});

// PATCH /api/users/:id  (change a user's name, office or role)
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id))
      return res.status(404).json({ error: "User not found" });

    const name = String(req.body.name ?? "").trim();
    const office = String(req.body.office ?? "").trim();
    const { role } = req.body;
    if (!office) return res.status(400).json({ error: "Office is required" });
    if (!["admin", "staff"].includes(role))
      return res.status(400).json({ error: "Role must be admin or staff" });
    // Stops the last admin from locking everyone out of user management.
    if (id === String(req.user.id) && role !== "admin")
      return res
        .status(400)
        .json({ error: "You can't remove your own admin role" });

    const user = await User.findByIdAndUpdate(
      id,
      {
        $set: { name, office, role },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: "after" },
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(toRow(user));
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ error: "Could not save user" });
  }
});

// DELETE /api/users/:id  (remove a user)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid user id" });
    }
    if (id === String(req.user.id)) {
      return res
        .status(400)
        .json({ error: "You can't remove your own account" });
    }

    // Bump the version before deleting so any in-flight token is rejected.
    await User.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });

    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({ message: "User removed" });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ error: "Could not remove user" });
  }
});

export default router;
