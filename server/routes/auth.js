import express from "express";
import { verifyGoogleToken } from "../utils/googleAuth.js";
import { signToken, verifyToken } from "../utils/jwt.js";
import { hashPassword, comparePassword } from "../utils/passwordHash.js";
import { setSessionCookie, clearSessionCookie } from "../utils/sessionCookie.js";
import { verifyRecaptchaToken } from "../utils/recaptcha.js";
import User from "../models/users.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Uploaded photo wins; otherwise fall back to the Google photo.
const displayPicture = (u) => u.picture || u.googlePicture || "";

const publicUser = (u) => ({
  name: u.name,
  office: u.office,
  id: u._id,
  email: u.email,
  role: u.role,
  status: u.status,
  picture: displayPicture(u),
  hasCustomPicture: !!u.picture,
});

const sessionToken = (user) =>
  signToken(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      ver: user.tokenVersion ?? 0,
    },
    "7d",
  );

async function requireLoginRecaptcha(req, res, token) {
  if (!process.env.RECAPTCHA_SECRET_KEY?.trim()) {
    res.status(503).json({ error: "Login verification is not configured" });
    return false;
  }

  try {
    const valid = await verifyRecaptchaToken(token, req.ip);
    if (!valid) {
      res.status(400).json({ error: "Complete the reCAPTCHA check and try again" });
      return false;
    }
    return true;
  } catch (err) {
    console.error("reCAPTCHA verification failed:", err.message);
    res.status(503).json({ error: "Could not verify reCAPTCHA. Please try again" });
    return false;
  }
}

// POST /api/auth/google
router.post("/google", async (req, res) => {
  try {
    const { idToken } = req.body ?? {};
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

    setSessionCookie(res, sessionToken(user));

    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(401).json({ error: "Google authentication failed" });
  }
});

// POST /api/auth/login  (password-based, for invited users who set a password instead)
router.post("/login", async (req, res) => {
  try {
    const { email, password, captchaToken } = req.body ?? {};
    if (!(await requireLoginRecaptcha(req, res, captchaToken))) return;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    setSessionCookie(res, sessionToken(user));

    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

// GET /api/auth/me  (restore the session on page load)
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// POST /api/auth/logout  (revoke the current token and clear the cookie)
router.post("/logout", async (req, res) => {
  const token = req.cookies?.session;

  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select("tokenVersion");
      if (user && (user.tokenVersion ?? 0) === (decoded.ver ?? 0)) {
        await User.updateOne(
          { _id: user._id },
          { $inc: { tokenVersion: 1 } },
        );
      }
    } catch (err) {
      // An invalid or expired token has no session left to revoke.
    }
  }

  clearSessionCookie(res);
  res.json({ ok: true });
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
    // Invalidate every session issued with the old password.
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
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
