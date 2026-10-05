import express from "express";
import { verifyGoogleToken } from "../utils/googleAuth.js";
import { signToken, verifyToken } from "../utils/jwt.js";
import { hashPassword, comparePassword } from "../utils/passwordHash.js";
import User from "../models/users.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Uploaded photo wins; otherwise fall back to the Google photo.
const displayPicture = (u) => u.picture || u.googlePicture || "";

// POST /api/auth/google
router.post("/google", async (req, res) => {
  try {
    const { idToken } = req.body;
    const payload = await verifyGoogleToken(idToken);

    if (!payload.email_verified) {
      return res.status(400).json({ error: "Email not verified" });
    }

    const user = await User.findOne({ email: payload.email.toLowerCase() });

    if (!user) {
      return res.status(403).json({
        error: "No account found for this email. Ask an admin to invite you.",
      });
    }

    let changed = false;

    if (!user.googleId) {
      user.googleId = payload.sub;
      user.status = "active";
      changed = true;
    }

    // Fill the name from Google only if an admin hasn't set one.
    if (!user.name && payload.name) {
      user.name = payload.name;
      changed = true;
    }

    // Keep the Google photo in its own field so removing an uploaded photo
    // can fall back to it without the two overwriting each other.
    if (payload.picture && user.googlePicture !== payload.picture) {
      user.googlePicture = payload.picture;
      changed = true;
    }

    if (changed) await user.save();

    const token = signToken(
      { id: user._id, email: user.email, role: user.role },
      "7d",
    );

    res.json({
      token,
      user: {
        name: user.name,
        office: user.office,
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        picture: displayPicture(user),
        hasCustomPicture: !!user.picture,
      },
    });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(401).json({ error: "Google authentication failed" });
  }
});

// POST /api/auth/login  (password-based, for invited users who set a password instead)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(
      { id: user._id, email: user.email, role: user.role },
      "7d",
    );

    res.json({
      token,
      user: {
        name: user.name,
        picture: displayPicture(user),
        hasCustomPicture: !!user.picture,
        office: user.office,
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// POST /api/auth/password  (set or change the logged-in user's password)
router.post("/password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Only ask for the current password if one is already set
    if (user.passwordHash) {
      const ok =
        currentPassword &&
        (await comparePassword(currentPassword, user.passwordHash));
      if (!ok) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }
    }

    user.passwordHash = await hashPassword(newPassword);
    await user.save();
    res.json({ message: "Password updated" });
  } catch (err) {
    console.error("Password update error:", err);
    res.status(500).json({ error: "Could not update password" });
  }
});

// POST /api/auth/picture  (save the logged-in user's uploaded photo)
router.post("/picture", requireAuth, async (req, res) => {
  try {
    const { picture } = req.body;

    // An empty string means "remove my photo"
    const isRemoval = picture === "";

    if (
      !isRemoval &&
      (typeof picture !== "string" ||
        !picture.startsWith("data:image/jpeg;base64,") ||
        picture.length > 90000)
    ) {
      return res.status(400).json({ error: "Invalid image" });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { picture },
      { new: true },
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({
      picture: displayPicture(user),
      hasCustomPicture: !!user.picture,
    });
  } catch (err) {
    console.error("Picture update error:", err);
    res.status(500).json({ error: "Could not update picture" });
  }
});

export default router;
