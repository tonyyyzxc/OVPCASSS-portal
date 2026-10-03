// What the portal can show inline for a given Drive file type.
//   "stream"  -> sent as-is; the browser shows it natively
//   "convert" -> Office file; Google Drive converts it to PDF for us
//   "none"    -> no inline preview (the page offers "Open in Drive")

// Only types that are safe to show inline. HTML and SVG are left out on purpose,
// because uploaded files are untrusted and those can run scripts.
const STREAM_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "text/plain",
]);

const GOOGLE_DOC = "application/vnd.google-apps.document";
const GOOGLE_SHEET = "application/vnd.google-apps.spreadsheet";
const GOOGLE_SLIDES = "application/vnd.google-apps.presentation";

// Office / OpenDocument type -> the Google format Drive can convert it to
const CONVERT_TYPES = {
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    GOOGLE_DOC,
  "application/msword": GOOGLE_DOC,
  "application/vnd.oasis.opendocument.text": GOOGLE_DOC,
  "application/rtf": GOOGLE_DOC,
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    GOOGLE_SHEET,
  "application/vnd.ms-excel": GOOGLE_SHEET,
  "application/vnd.oasis.opendocument.spreadsheet": GOOGLE_SHEET,
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    GOOGLE_SLIDES,
  "application/vnd.ms-powerpoint": GOOGLE_SLIDES,
  "application/vnd.oasis.opendocument.presentation": GOOGLE_SLIDES,
};

export function previewKind(mimeType) {
  if (STREAM_TYPES.has(mimeType)) return "stream";
  if (CONVERT_TYPES[mimeType]) return "convert";
  return "none";
}

export function googleTypeFor(mimeType) {
  return CONVERT_TYPES[mimeType] || null;
}
