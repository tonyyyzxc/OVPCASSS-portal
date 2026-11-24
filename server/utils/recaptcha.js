const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

export async function verifyRecaptchaToken(token, remoteIp) {
  const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
  if (!secret) throw new Error("RECAPTCHA_SECRET_KEY is not configured");
  if (typeof token !== "string" || !token.trim()) return false;

  const params = new URLSearchParams({ secret, response: token });
  if (remoteIp) params.set("remoteip", remoteIp);

  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  if (!response.ok) throw new Error(`reCAPTCHA verification returned ${response.status}`);

  const result = await response.json();
  return result.success === true;
}
