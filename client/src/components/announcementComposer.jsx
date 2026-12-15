import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Bold, Italic, List, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErrorNote, Field, FileIcon } from "@/components/common";
import { api } from "@/lib/api";
import { fileSize } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_FILES = 5;
const MAX_SIZE = 25 * 1024 * 1024;
const MAX_BODY = 5000;

const tools = [
  { name: "bold", label: "Bold", icon: Bold, run: (c) => c.toggleBold() },
  { name: "italic", label: "Italic", icon: Italic, run: (c) => c.toggleItalic() },
  { name: "bulletList", label: "Bullet list", icon: List, run: (c) => c.toggleBulletList() },
];

function Composer({ announcement, onClose, onSaved }) {
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    content: announcement?.body ?? "",
    contentType: "markdown",
    shouldRerenderOnTransaction: true, // so the toolbar shows what is active
    onUpdate: ({ editor: e }) => setBody(e.getMarkdown()),
    editorProps: {
      attributes: { class: "prose-note min-h-44 outline-none", "aria-label": "Message", role: "textbox" },
    },
  });

  const pickFiles = (e) => {
    const next = [...files, ...e.target.files];
    e.target.value = ""; // so the same file can be picked again after removing it
    const big = next.find((f) => f.size > MAX_SIZE);
    if (next.length > MAX_FILES) setError(`You can attach up to ${MAX_FILES} files.`);
    else if (big) setError(`${big.name} is ${fileSize(big.size)}. Files can be up to 25 MB.`);
    else {
      setError("");
      setFiles(next);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim()) {
      editor?.commands.focus();
      return setError("Write a message before posting.");
    }
    if (body.length > MAX_BODY) return setError(`Shorten the message to ${MAX_BODY.toLocaleString()} characters.`);
    setBusy(true);
    setError("");
    try {
      let saved;
      if (announcement) {
        saved = await api(`/api/announcements/${announcement.id}`, { method: "PATCH", body: { title, body } });
      } else {
        const form = new FormData();
        form.append("title", title);
        form.append("body", body);
        files.forEach((f) => form.append("files", f));
        saved = await api("/api/announcements", { method: "POST", body: form });
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid min-w-0 gap-5">
      <DialogHeader>
        <DialogTitle>{announcement ? "Edit announcement" : "New announcement"}</DialogTitle>
        <DialogDescription>Everyone with a portal account can read this.</DialogDescription>
      </DialogHeader>
      <ErrorNote error={error} />
      <Field label="Title" htmlFor="post-title">
        <Input id="post-title" required maxLength={200} autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      <div className="min-w-0 space-y-1.5">
        <p className="text-sm font-medium">Message</p>
        <div className="overflow-hidden rounded-md border border-input bg-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          <div role="toolbar" aria-label="Formatting" className="flex gap-1 border-b p-1">
            {tools.map(({ name, label, icon: Icon, run }) => (
              <button
                key={name}
                type="button"
                aria-label={label}
                aria-pressed={!!editor?.isActive(name)}
                title={label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => run(editor.chain().focus()).run()}
                className={cn("flex size-9 items-center justify-center rounded hover:bg-muted", editor?.isActive(name) && "bg-accent")}
              >
                <Icon className="size-4" />
              </button>
            ))}
            {body.length > MAX_BODY * 0.8 ? (
              <span className={cn("ml-auto self-center pr-2 text-[13px] tabular-nums", body.length > MAX_BODY ? "text-rejected" : "text-muted-foreground")}>
                {body.length.toLocaleString()} of {MAX_BODY.toLocaleString()}
              </span>
            ) : null}
          </div>
          <EditorContent editor={editor} className="max-h-72 overflow-y-auto px-3.5 py-3" />
        </div>
      </div>

      {announcement ? null : (
        <div className="space-y-2">
          <label className="flex w-fit cursor-pointer items-center gap-2 rounded text-sm font-medium text-info hover:underline has-focus-visible:outline-2 has-focus-visible:outline-ring">
            <Paperclip aria-hidden="true" className="size-4" />
            Attach files
            <span className="font-normal text-muted-foreground">up to {MAX_FILES}, 25 MB each</span>
            <input type="file" multiple onChange={pickFiles} className="sr-only" />
          </label>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-md bg-muted px-3 py-2 text-sm">
              <FileIcon name={f.name} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-[13px] text-muted-foreground">{fileSize(f.size)}</span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                aria-label={`Remove ${f.name}`}
                className="rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {announcement ? (busy ? "Saving…" : "Save changes") : busy ? "Posting…" : "Post announcement"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// Pass `announcement` to edit one, or leave it out to write a new one.
export default function AnnouncementComposer({ open, announcement, onClose, onSaved }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* A click outside is easy to make by accident and would lose the draft. */}
      <DialogContent className="max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
        <Composer announcement={announcement} onClose={onClose} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}
