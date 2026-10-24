import { useState, useEffect } from "react";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { FadeIn, fadeTransition, Skeleton, StreakBar } from "../components/loading";
import {
  ArrowLeft,
  Megaphone,
  FileText,
  Download,
  Trash2,
  Pin,
  PinOff,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

// Only these open in a new tab. Anything else (Word, Excel, and especially
// HTML/SVG, which could run scripts) is downloaded instead.
const PREVIEW_EXT = /\.(pdf|txt|png|jpe?g|gif|webp)$/i;
const PREVIEW_TYPES = [
  "application/pdf",
  "text/plain",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
];

const extensionOf = (name) =>
  name.includes(".") ? name.split(".").pop().toLowerCase() : "file";

export default function AnnouncementDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/announcements/${id}`, {
          headers: authHeaders(),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load");
        setAnnouncement(data);
        setError("");
      } catch (err) {
        if (err.name !== "AbortError")
          setError(err.message || "Could not load announcement");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [id]);

  const getBlob = async (file) => {
    const res = await fetch(
      `${API_URL}/api/announcements/${id}/files/${file.id}`,
      { headers: authHeaders() },
    );
    if (!res.ok) throw new Error();
    return res.blob();
  };

  const saveBlob = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  const download = async (file) => {
    try {
      saveBlob(await getBlob(file), file.name);
    } catch {
      setError("Could not download file");
    }
  };

  // Opens the file in a new tab when the browser can show it, otherwise downloads it.
  // The tab is opened first, straight from the click, so pop-up blockers allow it.
  const open = async (file) => {
    const tab = PREVIEW_EXT.test(file.name) ? window.open("", "_blank") : null;
    try {
      const blob = await getBlob(file);
      if (tab && PREVIEW_TYPES.includes(blob.type.split(";")[0])) {
        tab.location.href = URL.createObjectURL(blob);
        return;
      }
      tab?.close();
      saveBlob(blob, file.name);
    } catch {
      tab?.close();
      setError("Could not open file");
    }
  };

  const togglePin = async () => {
    try {
      const res = await fetch(`${API_URL}/api/announcements/${id}/pin`, {
        method: "PATCH",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: !announcement.pinned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update pin");
      setAnnouncement((prev) => ({ ...prev, ...data }));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this announcement and its files?")) return;
    try {
      const res = await fetch(`${API_URL}/api/announcements/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      navigate("/announcements");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-4 w-full">
      {loading && <p role="status" className="sr-only">Loading...</p>}
      <button
        onClick={() => navigate("/announcements")}
        className="flex items-center gap-1.5 text-sm text-black/60 hover:text-black w-fit"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        Back to announcements
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading && (
        <div className="bg-white border border-black/10 rounded-xl p-8 w-full" aria-hidden="true">
          <div className="flex items-start gap-5">
            <Skeleton className="w-12 h-12 rounded-full shrink-0" />
            <div className="flex-1 min-w-0"><Skeleton className="h-9 w-4/5" /><Skeleton className="h-4 w-2/5 mt-3" /></div>
          </div>
          <div className="border-t border-black/10 my-6" />
          <div className="space-y-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div>
          <div className="mt-8"><Skeleton className="mb-3 h-4 w-24" /><div className="grid grid-cols-1 md:grid-cols-2 gap-3"><Skeleton className="h-16" /><Skeleton className="h-16" /></div></div>
        </div>
      )}

      {!loading && announcement && (
        <FadeIn from="bottom" delay={0.3}>
        <div className="bg-white border border-black/10 rounded-xl p-8 w-full">
          <div className="flex items-start gap-5">
            <div className="w-12 h-12 rounded-full bg-yellow-50 text-yellow-700 flex items-center justify-center shrink-0">
              <Megaphone className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <motion.header initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} transition={fadeTransition} className="flex-1 min-w-0">
              <h2 className="text-3xl font-normal text-black wrap-break-word">
                {announcement.title}
              </h2>
              <p className="text-sm text-black/60 mt-2">
                {announcement.postedBy}
                {announcement.office ? ` (${announcement.office})` : ""} •{" "}
                {announcement.date}
              </p>
            </motion.header>
            <div className="flex gap-2 shrink-0">
              {announcement.canPin && (
                <button
                  onClick={togglePin}
                  className="flex items-center gap-1.5 border border-black/10 text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-black/5"
                >
                  {announcement.pinned ? (
                    <PinOff className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : (
                    <Pin className="w-3.5 h-3.5" strokeWidth={1.75} />
                  )}
                  {announcement.pinned ? "Unpin" : "Pin"}
                </button>
              )}
              {announcement.canDelete && (
                <button
                  onClick={remove}
                  className="flex items-center gap-1.5 border border-black/10 text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-black/5"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Delete
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-black/10 my-6" />

          <div className="text-base text-black leading-relaxed wrap-break-word [&_strong]:font-semibold [&_em]:italic [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p+p]:mt-3 [&_p+ul]:mt-3 [&_ul+p]:mt-3">
            <Markdown remarkPlugins={[remarkBreaks]}>
              {announcement.body}
            </Markdown>
          </div>

          {announcement.files.length > 0 && (
            <div className="mt-8">
              <p className="text-sm font-medium text-black mb-3">Attachments</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {announcement.files.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-stretch border border-black/10 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => open(f)}
                      className="flex flex-1 min-w-0 items-center gap-3 p-3 text-left hover:bg-black/5"
                    >
                      <div className="w-10 h-10 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                        <FileText
                          className="w-5 h-5 text-black/60"
                          strokeWidth={1.75}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-black truncate">
                          {f.name}
                        </p>
                        <p className="text-xs text-black/50">
                          {extensionOf(f.name)}
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => download(f)}
                      aria-label={`Download ${f.name}`}
                      className="px-3 border-l border-black/10 hover:bg-black/5 flex items-center"
                    >
                      <Download
                        className="w-4 h-4 text-black/60"
                        strokeWidth={1.75}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        </FadeIn>
      )}
      <AnimatePresence>{loading && <StreakBar />}</AnimatePresence>
    </div>
    </MotionConfig>
  );
}
