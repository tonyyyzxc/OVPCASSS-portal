import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote, Field, FileIcon } from "@/components/common";
import { uploadForm } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { fileSize } from "@/lib/format";
import { officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const MAX_SIZE = 25 * 1024 * 1024;

function UploadForm({ request, onClose, onUploaded }) {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const busy = progress !== null;

  const choose = (picked) => {
    if (!picked) return;
    if (picked.size > MAX_SIZE) {
      setError(`${picked.name} is ${fileSize(picked.size)}. Files can be up to 25 MB.`);
      return;
    }
    setError("");
    setFile(picked);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Choose a file to upload.");
    const form = new FormData();
    form.append("file", file);
    if (request) form.append("requestId", request.id);
    if (notes.trim()) form.append("notes", notes.trim());
    setError("");
    setProgress(0);
    try {
      onUploaded(await uploadForm("/api/drive/upload", form, setProgress));
      onClose();
    } catch (err) {
      setError(err.message);
      setProgress(null);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{request ? `Upload “${request.title}”` : "Upload document"}</DialogTitle>
        <DialogDescription>
          {request?.note || `It will be filed under ${officeShort(user.office) || "your office"} and sent for review.`}
        </DialogDescription>
      </DialogHeader>

      <ErrorNote error={error} />

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input px-4 py-6 text-center transition-colors hover:border-ring has-focus-visible:border-ring",
          dragging && "border-ring bg-accent",
        )}
      >
        {file ? (
          <>
            <FileIcon name={file.name} className="size-7" />
            <span className="max-w-full font-medium wrap-break-word">{file.name}</span>
            <span className="text-sm text-muted-foreground">{fileSize(file.size)}. Click to choose another.</span>
          </>
        ) : (
          <>
            <UploadCloud aria-hidden="true" strokeWidth={1.5} className="size-7 text-muted-foreground" />
            <span className="font-medium">Drop a file here, or click to choose</span>
            <span className="text-sm text-muted-foreground">Up to 25 MB</span>
          </>
        )}
        <input
          type="file"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            choose(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>

      <Field label="Note for the reviewer (optional)" htmlFor="upload-notes">
        <Textarea
          id="upload-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          rows={2}
          disabled={busy}
        />
      </Field>

      {busy ? (
        <div role="status" className="space-y-1.5 text-sm text-muted-foreground">
          <div className="h-2 overflow-hidden rounded-sm bg-muted">
            <div className="h-full origin-left bg-marigold transition-transform" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          {progress < 100 ? `Uploading, ${progress}%` : "Saving to the shared drive…"}
        </div>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Uploading…" : "Upload document"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function UploadDocumentModal({ open, request, onClose, onUploaded }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <UploadForm request={request} onClose={onClose} onUploaded={onUploaded} />
      </DialogContent>
    </Dialog>
  );
}
