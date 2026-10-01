import { google } from "googleapis";
import { Readable } from "stream";

// drive.file: app only sees files it created (avoids Google's restricted-scope review)
const USER_SCOPES = ["https://www.googleapis.com/auth/drive.file"];

// Env vars are read inside functions so load order of dotenv doesn't matter.
export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_DRIVE_REDIRECT_URI,
  );
}

export function getAuthUrl(state) {
  return oauthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // makes Google return a refresh token every time
    scope: USER_SCOPES,
    state,
  });
}

// Shared drive: one service account that is a member of the school folder.
export function serviceDrive() {
  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });
  return google.drive({ version: "v3", auth });
}

// Personal drive: built from the user's stored refresh token.
export function userDrive(refreshToken) {
  const client = oauthClient();
  client.setCredentials({ refresh_token: refreshToken });
  return google.drive({ version: "v3", auth: client });
}

export async function listFolder(drive, folderId) {
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: "files(id, name, modifiedTime, webViewLink, owners(displayName))",
    orderBy: "modifiedTime desc",
    pageSize: 100,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  return res.data.files || [];
}

// Find or create the app's folder in the user's own Drive.
export async function ensureUserFolder(drive, name = "OVPCASSS Portal") {
  const found = await drive.files.list({
    q: `name = '${name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id)",
  });
  if (found.data.files?.length) return found.data.files[0].id;

  const created = await drive.files.create({
    requestBody: { name, mimeType: "application/vnd.google-apps.folder" },
    fields: "id",
  });
  return created.data.id;
}

export async function uploadFile(drive, folderId, file) {
  const res = await drive.files.create({
    requestBody: { name: file.originalname, parents: [folderId] },
    media: { mimeType: file.mimetype, body: Readable.from(file.buffer) },
    fields: "id, name, modifiedTime, webViewLink",
    supportsAllDrives: true,
  });
  return res.data;
}
