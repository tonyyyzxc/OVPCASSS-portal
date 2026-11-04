const COOKIE_NAME = "session";
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const baseOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

export function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, { ...baseOptions(), maxAge: MAX_AGE });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, baseOptions());
}
