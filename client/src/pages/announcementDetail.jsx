import { lazy, Suspense, useState } from "react";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, ErrorNote, FileIcon, Panel, Skeleton } from "@/components/common";
import { api, API_URL, useResource } from "@/lib/api";
import { useFeedback } from "@/lib/feedbackContext";
import { dateTime } from "@/lib/format";
import { officeName } from "@/lib/offices";

const AnnouncementComposer = lazy(() => import("@/components/announcementComposer"));

// Only these open in a new tab. Anything else (especially HTML/SVG, which
// could run scripts) is downloaded instead.
const PREVIEW_EXT = /\.(pdf|txt|png|jpe?g|gif|webp)$/i;
const PREVIEW_TYPES = ["application/pdf", "text/plain", "image/png", "image/jpeg", "image/gif", "image/webp"];
// The server turns these into a PDF for viewing.
const OFFICE_EXT = /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf)$/i;

const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

function Attachments({ id, files }) {
  const { toast } = useFeedback();
  const getBlob = async (file, suffix = "") => {
    const res = await fetch(`${API_URL}/api/announcements/${id}/files/${file.id}${suffix}`, { credentials: "include" });
    if (!res.ok) throw new Error("Failed");
    return res.blob();
  };

  const download = async (file) => {
    try {
      saveBlob(await getBlob(file), file.name);
    } catch {
      toast(`${file.name} didn’t download. Try again.`, "error");
    }
  };

  // The tab is opened first, straight from the click, so pop-up blockers allow it.
  const open = async (file) => {
    const office = OFFICE_EXT.test(file.name);
    if (!office && !PREVIEW_EXT.test(file.name)) return download(file);
    const tab = window.open("", "_blank");
    if (tab) tab.document.body.textContent = "Opening the file…";
    try {
      const blob = await getBlob(file, office ? "/preview" : "");
      if (tab && PREVIEW_TYPES.includes(blob.type.split(";")[0])) tab.location.href = URL.createObjectURL(blob);
      else {
        tab?.close();
        saveBlob(blob, file.name);
      }
    } catch {
      tab?.close();
      if (office) download(file);
      else toast(`${file.name} didn’t open. Try again.`, "error");
    }
  };

  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="mb-3 font-display text-lg font-semibold">Attached files</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {files.map((f) => (
          <li key={f.id} className="flex min-w-0 items-center rounded-md border">
            <button
              type="button"
              onClick={() => open(f)}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-l-md p-3 text-left text-sm font-medium hover:bg-muted"
            >
              <FileIcon name={f.name} />
              <span className="truncate">{f.name}</span>
            </button>
            <Button variant="ghost" size="icon" onClick={() => download(f)} aria-label={`Download ${f.name}`}>
              <Download />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Detail({ id }) {
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const { data: a, loading, error, setData, reload } = useResource(`/api/announcements/${id}`);
  const [editing, setEditing] = useState(false);

  const togglePin = async () => {
    try {
      const result = await api(`/api/announcements/${id}/pin`, { method: "PATCH", body: { pinned: !a.pinned } });
      setData((prev) => ({ ...prev, ...result }));
      toast(result.pinned ? "Pinned to the top" : "Unpinned");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this announcement?",
      description: `“${a.title}” and any attached files will be removed for everyone. This can’t be undone.`,
      action: "Delete announcement",
    });
    if (!ok) return;
    try {
      await api(`/api/announcements/${id}`, { method: "DELETE" });
      toast("Announcement deleted");
      navigate("/announcements", { replace: true });
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/announcements"
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> All announcements
        </Link>
        {a ? (
          <div className="flex gap-2">
            {a.canPin ? (
              <Button variant="outline" size="sm" onClick={togglePin}>
                {a.pinned ? <PinOff /> : <Pin />} {a.pinned ? "Unpin" : "Pin to top"}
              </Button>
            ) : null}
            {a.canEdit ? (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </Button>
            ) : null}
            {a.canDelete ? (
              <Button variant="outline" size="sm" onClick={remove}>
                <Trash2 /> Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <ErrorNote error={error} onRetry={reload} />

      {loading ? (
        <Panel className="space-y-4 p-6 sm:p-10">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-8 h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </Panel>
      ) : a ? (
        <Panel className="p-6 sm:p-10">
          <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight wrap-break-word sm:text-4xl">{a.title}</h1>
          <div className="mt-4 mb-8 flex items-center gap-3">
            <Avatar name={a.postedBy} className="size-10" />
            <p className="text-sm leading-snug">
              <span className="font-semibold">{a.postedBy}</span>
              <span className="block text-muted-foreground">
                {a.office ? `${officeName(a.office)}, ` : ""}
                {dateTime(a.createdAt)}
                {a.edited ? " (edited)" : ""}
              </span>
            </p>
          </div>
          <div className="prose-note max-w-[70ch] text-[17px]">
            <Markdown remarkPlugins={[remarkBreaks]}>{a.body}</Markdown>
          </div>
          {a.files?.length ? <Attachments id={id} files={a.files} /> : null}
        </Panel>
      ) : null}

      <Suspense>
        {editing ? (
          <AnnouncementComposer
            open
            announcement={a}
            onClose={() => setEditing(false)}
            onSaved={(saved) => {
              setData((prev) => ({ ...prev, ...saved }));
              toast("Changes saved");
            }}
          />
        ) : null}
      </Suspense>
    </div>
  );
}

export default function AnnouncementDetail() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
