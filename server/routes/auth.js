import express from "express";
import { verifyGoogleToken } from "../utils/googleAuth.js";
import { signToken, verifyToken } from "../utils/jwt.js";
import { hashPassword, comparePassword } from "../utils/passwordHash.js";
import User from "../models/users.js";

const router = express.Router();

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

    if (!user.googleId) {
      user.googleId = payload.sub;
      user.status = "active";
      await user.save();
    }

    const token = signToken(
      { id: user._id, email: user.email, role: user.role },
      "7d",
    );

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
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

export default router;
