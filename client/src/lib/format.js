const fmt = (options) => {
  const f = new Intl.DateTimeFormat("en-US", options);
  return (d) => (d ? f.format(new Date(d)) : "");
};

export const shortDate = fmt({ month: "short", day: "numeric" });
export const fullDate = fmt({ month: "short", day: "numeric", year: "numeric" });
export const longDay = fmt({ weekday: "long", month: "long", day: "numeric" });
export const time = fmt({ hour: "numeric", minute: "2-digit" });
export const dateTime = fmt({
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

// Local calendar day as "YYYY-MM-DD".
export const dayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

const DAY = 86400000;
export const timeAgo = (d) => {
  const diff = Date.now() - new Date(d).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < DAY) return `${Math.floor(diff / 3600000)} hr ago`;
  if (diff < 7 * DAY) {
    const days = Math.floor(diff / DAY);
    return days === 1 ? "yesterday" : `${days} days ago`;
  }
  return fullDate(d);
};

// Deadline wording for a "YYYY-MM-DD" due date.
export const dueLabel = (due) => {
  if (!due) return "";
  const days = Math.round((new Date(`${due}T00:00`) - new Date(`${dayKey()}T00:00`)) / DAY);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days === -1) return "1 day overdue";
  if (days < 0) return `${-days} days overdue`;
  return `Due ${shortDate(`${due}T00:00`)}`;
};
// A request still needs a file from the office in these states.
export const isOpenRequest = (r) => r.state === "Waiting" || r.state === "Rejected";
export const isOverdue = (r) => isOpenRequest(r) && !!r.dueDate && r.dueDate < dayKey();

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const fileSize = (bytes) =>
  bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
export const plainText = (markdown = "") =>
  markdown
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[*_`#>\\]/g, "")
    .replace(/([^.!?:,;\s])\s*\n+/g, "$1. ") // so list items don't run together
    .replace(/\s+/g, " ")
    .trim();
