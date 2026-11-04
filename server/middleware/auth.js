import { verifyToken } from "../utils/jwt.js";
import User from "../models/users.js";

export async function requireAuth(req, res, next) {
  const token = req.cookies?.session;
  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select(
      "name email office role status picture googlePicture tokenVersion",
    );

    if (!user || (user.tokenVersion ?? 0) !== (decoded.ver ?? 0)) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
