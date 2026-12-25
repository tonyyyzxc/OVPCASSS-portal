import crypto from "node:crypto";

const COOKIE_NAME = "csrf_token";
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function sign(value) {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET || "")
    .update(value)
    .digest("base64url");
}

export function issueCsrfToken(req, res) {
  const random = crypto.randomBytes(32).toString("base64url");
  const token = `${random}.${sign(random)}`;
  res.cookie(COOKIE_NAME, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 2 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
}

export function requireCsrf(req, res, next) {
  if (!UNSAFE_METHODS.has(req.method.toUpperCase())) return next();

  const allowedOrigin = process.env.CLIENT_URL?.replace(/\/$/, "");
  const origin = req.get("origin");
  const secFetchSite = req.get("sec-fetch-site");
  if (secFetchSite === "cross-site") return res.status(403).json({ error: "Invalid request origin" });
  if (origin && allowedOrigin && origin !== allowedOrigin)
    return res.status(403).json({ error: "Invalid request origin" });

  const cookieToken = req.cookies?.[COOKIE_NAME];
  const headerToken = req.get("x-csrf-token");
  if (!cookieToken || !headerToken || cookieToken !== headerToken)
    return res.status(403).json({ error: "Invalid CSRF token" });

  const [random, signature, ...extra] = headerToken.split(".");
  const expected = sign(random);
  if (!random || !signature || extra.length ||
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }

  next();
}
