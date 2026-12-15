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

// Accepts one folder id or an array of them. Sub-folders are not returned.
export async function listFolder(drive, folderIds) {
  const ids = Array.isArray(folderIds) ? folderIds : [folderIds];
  const inFolders = ids.map((id) => `'${id}' in parents`).join(" or ");
  const files = [];
  let pageToken;
  do {
    const res = await drive.files.list({
    q: `(${inFolders}) and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
    fields:
      "nextPageToken, files(id, name, mimeType, modifiedTime, webViewLink, owners(displayName))",
    orderBy: "modifiedTime desc",
    pageSize: 100,
    pageToken,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
    files.push(...(res.data.files || []));
    pageToken = res.data.nextPageToken;
  } while (pageToken);
  return files;
}

// Find or create a folder in the user's own Drive (optionally inside parentId).
export async function ensureUserFolder(drive, name, parentId) {
  const inParent = parentId ? ` and '${parentId}' in parents` : "";
  const found = await drive.files.list({
    q: `name = '${name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${inParent}`,
    fields: "files(id)",
  });
  if (found.data.files?.length) return found.data.files[0].id;

  const created = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    },
    fields: "id",
  });
  return created.data.id;
}

export async function uploadFile(drive, folderId, file) {
  const res = await drive.files.create({
    requestBody: { name: file.originalname, parents: [folderId] },
    media: { mimeType: file.mimetype, body: Readable.from(file.buffer) },
    fields: "id, name, mimeType, modifiedTime, webViewLink",
    supportsAllDrives: true,
  });
  return res.data;
}

export async function getFile(drive, fileId) {
  const res = await drive.files.get({
    fileId,
    fields:
      "id, name, mimeType, size, modifiedTime, webViewLink, parents, owners(displayName)",
    supportsAllDrives: true,
  });
  return res.data;
}

// Move a file into toFolderId (same file id, so links and records keep working).
export async function moveFile(drive, fileId, toFolderId) {
  const res = await drive.files.get({
    fileId,
    fields: "parents",
    supportsAllDrives: true,
  });
  const current = res.data.parents || [];
  if (current.length === 1 && current[0] === toFolderId) return; // already there

  const removeParents = current.filter((p) => p !== toFolderId).join(",");
  await drive.files.update({
    fileId,
    addParents: toFolderId,
    ...(removeParents ? { removeParents } : {}),
    fields: "id, parents",
    supportsAllDrives: true,
  });
}

// The file's bytes as a stream (for PDFs, images, text).
export async function downloadStream(drive, fileId) {
  const res = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "stream" },
  );
  return res.data;
}

// Office file -> PDF using Google's own converter:
// make a temporary Google-format copy, export it as PDF, then delete the copy.
export async function convertToPdf(drive, fileId, googleMimeType) {
  let copyId;
  try {
    const copy = await drive.files.copy({
      fileId,
      // "root" keeps the temp copy out of the portal's folders
      requestBody: {
        name: `preview-${fileId}`,
        mimeType: googleMimeType,
        parents: ["root"],
      },
      fields: "id",
      supportsAllDrives: true,
    });
    copyId = copy.data.id;

    const pdf = await drive.files.export(
      { fileId: copyId, mimeType: "application/pdf" },
      { responseType: "arraybuffer" },
    );
    return Buffer.from(pdf.data);
  } finally {
    if (copyId) {
      await drive.files
        .delete({ fileId: copyId, supportsAllDrives: true })
        .catch((e) => console.error("Preview cleanup failed:", e.message));
    }
  }
}

export async function deleteFile(drive, fileId) {
  await drive.files.delete({ fileId, supportsAllDrives: true });
}
