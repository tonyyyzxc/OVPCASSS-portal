import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Paperclip,
  X,
  Bold,
  Italic,
  List,
  Pin,
  PinOff,
  Trash2,
  Megaphone,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { FadeIn, fadeTransition, Skeleton, StreakBar } from "../components/loading";

const API_URL = import.meta.env.VITE_API_URL;
const MAX_FILES = 5;
const MAX_BODY = 5000;

const inputClass =
  "w-full border border-black/10 rounded-lg px-3 py-2 text-sm bg-transparent";

const toolbarButton = (active) =>
  `w-8 h-8 flex items-center justify-center rounded-md hover:bg-black/5 dark:hover:bg-white/10 ${
    active ? "bg-black/10 dark:bg-white/20" : ""
  }`;
const primaryButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 text-sm font-semibold text-black transition-colors hover:bg-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-black";

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState("");
  const [posting, setPosting] = useState(false);
  const [menu, setMenu] = useState(null); // right-click menu: { x, y, a }

  // Only bold, italic and bullets are kept. The message is saved as Markdown text.
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        orderedList: false,
        link: false,
        underline: false,
      }),
      Markdown,
    ],
    content: "",
    shouldRerenderOnTransaction: true, // so the toolbar buttons show what is active
    onUpdate: ({ editor }) => setBody(editor.getMarkdown()),
    editorProps: { attributes: { class: "outline-none min-h-[14rem]" } },
  });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/announcements`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        setAnnouncements(await res.json());
        setError("");
      } catch (err) {
        if (err.name !== "AbortError") setError("Could not load announcements");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  const closeForm = () => {
    setShowForm(false);
    setTitle("");
    setBody("");
    editor?.commands.clearContent();
    setFiles([]);
    setFormError("");
  };

  const pickFiles = (e) => {
    const picked = Array.from(e.target.files);
    e.target.value = ""; // so the same file can be picked again after removing it
    const next = [...files, ...picked];
    if (next.length > MAX_FILES) {
      setFormError(`You can attach up to ${MAX_FILES} files`);
      return;
    }
    setFormError("");
    setFiles(next);
  };

  const post = async () => {
    if (!title.trim() || !body.trim()) {
      setFormError("Title and message are required");
      return;
    }
    if (body.length > MAX_BODY) {
      setFormError(`Message must be ${MAX_BODY} characters or less`);
      return;
    }
    const formData = new FormData();
    formData.append("title", title);
    formData.append("body", body);
    files.forEach((f) => formData.append("files", f));

    setPosting(true);
    setFormError("");
    try {
      const res = await fetch(`${API_URL}/api/announcements`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not post announcement");
      setAnnouncements((prev) => [data, ...prev]);
      closeForm();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setPosting(false);
    }
  };

  // Closes the right-click menu on Escape, scroll or resize.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  // Only cards the user can act on get the custom menu; otherwise the
  // browser's normal right-click menu is left alone.
  const openMenu = (e, a) => {
    if (!a.canPin && !a.canDelete) return;
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, a });
  };

  const togglePin = async (a) => {
    setMenu(null);
    try {
      const res = await fetch(`${API_URL}/api/announcements/${a.id}/pin`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: !a.pinned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update pin");
      setAnnouncements((prev) =>
        prev.map((x) => (x.id === a.id ? { ...x, ...data } : x)),
      );
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (a) => {
    setMenu(null);
    if (!window.confirm("Delete this announcement and its files?")) return;
    try {
      const res = await fetch(`${API_URL}/api/announcements/${a.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      setAnnouncements((prev) => prev.filter((x) => x.id !== a.id));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const pinned = announcements.filter((a) => a.pinned);
  const others = announcements.filter((a) => !a.pinned);

  const renderCard = (a) => (
    <div
      key={a.id}
      onContextMenu={(e) => openMenu(e, a)}
      className="group rounded-xl border border-black/10 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-black/20 hover:shadow-md dark:border-white/10"
    >
      <Link
        to={`/announcements/${a.id}`}
        className="text-base font-semibold leading-snug text-black transition-colors group-hover:text-yellow-700 hover:underline dark:group-hover:text-yellow-400"
      >
        {a.title}
      </Link>
      <p className="mt-2 text-xs text-black/40">{a.date}</p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/5 pt-4 dark:border-white/10">
        <p className="text-xs text-black/50">
          Posted by {a.office || a.postedBy}
          {a.pinned && a.pinnedBy ? ` • Pinned by ${a.pinnedBy}` : ""}
        </p>
        {a.fileCount > 0 && (
          <p className="flex items-center gap-1 text-xs text-black/50">
            <Paperclip className="w-3 h-3" strokeWidth={1.75} />
            {a.fileCount} {a.fileCount === 1 ? "file" : "files"}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-4">
      {loading && <p role="status" className="sr-only">Loading...</p>}
      {loading ? (
      <header className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-lg font-semibold text-black">Announcements</h2>
          <button
          onClick={() => setShowForm(true)}
          className={primaryButtonClass}
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          New announcement
        </button>
      </header>
      ) : (
      <motion.header initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} transition={fadeTransition} className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-black">Announcements</h2>
          <p className="mt-1 text-sm text-black/50">Updates and notices from across the offices.</p>
        </div>
        <button onClick={() => setShowForm(true)} className={primaryButtonClass}>
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          New announcement
        </button>
      </motion.header>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && !error && announcements.length === 0 && (
        <section className="flex min-h-[min(58vh,34rem)] flex-col items-center justify-center rounded-2xl border border-black/10 bg-white px-6 py-12 text-center dark:border-white/10">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-400/15 text-yellow-700 dark:text-yellow-400">
            <Megaphone className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-black">No announcements yet.</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-black/50">
            New updates will appear here once they’re shared.
          </p>
        </section>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="bg-white border border-black/10 rounded-xl p-5">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="mt-2 h-3 w-20" />
              <div className="mt-3 flex items-center justify-between">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-3 w-12" />
              </div>
            </div>
          ))}
        </div>
      ) : (
      <FadeIn from="bottom" delay={0.3}>
      <>
      {/* Pinned announcements */}
      {pinned.length > 0 && (
        <section className="mb-8 flex flex-col gap-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-black">
            <Pin className="w-4 h-4" strokeWidth={1.75} />
            Pinned announcements
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pinned.map(renderCard)}
          </div>
        </section>
      )}

      {/* Announcement feed */}
      {others.length > 0 && (
        <div className="flex flex-col gap-4">
          {pinned.length > 0 && (
            <h3 className="text-sm font-semibold text-black">
              Other announcements
            </h3>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {others.map(renderCard)}
          </div>
        </div>
      )}
      </>
      </FadeIn>
      )}

      {/* Right-click menu */}
      {menu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              left: Math.min(menu.x, window.innerWidth - 184),
              top: Math.min(menu.y, window.innerHeight - 96),
            }}
            className="absolute w-44 bg-white border border-black/10 rounded-lg shadow-lg py-1 text-sm"
          >
            {menu.a.canPin && (
              <button
                onClick={() => togglePin(menu.a)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-black/5"
              >
                {menu.a.pinned ? (
                  <PinOff className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <Pin className="w-4 h-4" strokeWidth={1.75} />
                )}
                {menu.a.pinned ? "Unpin" : "Pin"}
              </button>
            )}
            {menu.a.canDelete && (
              <button
                onClick={() => remove(menu.a)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-black/5"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* New announcement form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col gap-5 overflow-y-auto rounded-2xl border border-black/10 bg-white p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-black/10 pb-4 dark:border-white/10">
              <p className="text-lg font-semibold text-black">New announcement</p>
              <button onClick={closeForm} aria-label="Close" className="rounded-lg p-2 text-black/50 transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="Title"
              className={`${inputClass} h-11 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20`}
            />
            <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
              <div className="flex gap-1 border-b border-black/10 bg-black/2 p-1.5 dark:border-white/10 dark:bg-white/3">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  aria-label="Bold"
                  title="Bold (Ctrl+B)"
                  className={toolbarButton(editor?.isActive("bold"))}
                >
                  <Bold className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  aria-label="Italic"
                  title="Italic (Ctrl+I)"
                  className={toolbarButton(editor?.isActive("italic"))}
                >
                  <Italic className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    editor.chain().focus().toggleBulletList().run()
                  }
                  aria-label="Bullet list"
                  title="Bullet list (Ctrl+Shift+8)"
                  className={toolbarButton(editor?.isActive("bulletList"))}
                >
                  <List className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
              <EditorContent
                editor={editor}
                className="max-h-80 overflow-y-auto px-4 py-3 text-sm [&_strong]:font-semibold [&_em]:italic [&_ul]:list-disc [&_ul]:pl-6 [&_p]:min-h-5 [&_p+p]:mt-2 [&_p+ul]:mt-2 [&_ul+p]:mt-2"
              />
              <p
                className={`text-xs text-right px-3 pb-2 ${
                  body.length > MAX_BODY ? "text-red-600" : "text-black/40"
                }`}
              >
                {body.length}/{MAX_BODY}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium text-black/70 transition-colors hover:text-black dark:text-white/70 dark:hover:text-white">
                <Paperclip className="w-4 h-4" strokeWidth={1.75} />
                Attach files (up to {MAX_FILES})
                <input
                  type="file"
                  multiple
                  onChange={pickFiles}
                  className="hidden"
                />
              </label>
              {files.map((f, i) => (
                <div
                  key={`${f.name}-${i}`}
                  className="flex items-center justify-between text-xs text-black/70 border border-black/10 rounded-lg px-3 py-1.5"
                >
                  <span className="truncate">{f.name}</span>
                  <button
                    onClick={() =>
                      setFiles(files.filter((_, idx) => idx !== i))
                    }
                    aria-label={`Remove ${f.name}`}
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-black/10 pt-4 sm:flex-row dark:border-white/10">
              <button
                onClick={closeForm}
                className="border border-black/10 rounded-lg px-4 h-10 text-sm font-medium hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                onClick={post}
                disabled={posting}
                className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {posting ? "Posting..." : "Post announcement"}
              </button>
            </div>
          </div>
        </div>
      )}
      <AnimatePresence>{loading && <StreakBar />}</AnimatePresence>
    </div>
    </MotionConfig>
  );
}
