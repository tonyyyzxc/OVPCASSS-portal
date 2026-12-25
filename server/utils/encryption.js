import crypto from "node:crypto";

const PREFIX = "enc:v1:";

function encryptionKey() {
  const configured = process.env.SECRET_ENCRYPTION_KEY?.trim();
  if (!configured) throw new Error("SECRET_ENCRYPTION_KEY is not configured");

  let key;
  if (/^[a-fA-F0-9]{64}$/.test(configured)) key = Buffer.from(configured, "hex");
  else key = Buffer.from(configured, "base64");

  if (key.length !== 32) throw new Error("SECRET_ENCRYPTION_KEY must be 32 bytes");
  return key;
}

export function encryptSecret(value) {
  if (!value) return value;
  if (value.startsWith(PREFIX)) return value;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

export function decryptSecret(value) {
  if (!value) return value;
  if (!value.startsWith(PREFIX)) return value;

  const payload = value.slice(PREFIX.length);
  const [ivValue, tagValue, ciphertextValue, ...extra] = payload.split(":");
  if (!ivValue || !tagValue || !ciphertextValue || extra.length)
    throw new Error("Invalid encrypted secret");

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(ivValue, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagValue, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextValue, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
