import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ExternalLink, Maximize2, Trash2, X } from "lucide-react";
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
import { Avatar, EmptyState, ErrorNote, Field, FileIcon, Panel, Skeleton, StatusBadge } from "@/components/common";
import { api, API_URL, useResource } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { useFeedback } from "@/lib/feedbackContext";
import { dateTime, timeAgo } from "@/lib/format";
import { officeShort } from "@/lib/offices";

function Preview({ doc }) {
  const [preview, setPreview] = useState({ state: doc.previewKind === "none" ? "none" : "loading" });

  useEffect(() => {
    if (doc.previewKind === "none") return;
    const controller = new AbortController();
    let url = "";
    fetch(`${API_URL}/api/drive/${doc.id}/preview`, { credentials: "include", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Preview failed");
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        setPreview({ state: "ready", url, isImage: blob.type.startsWith("image/") });
      })
      .catch((err) => err.name !== "AbortError" && setPreview({ state: "error" }));
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, doc.previewKind]);

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b py-2 pr-2 pl-5">
        <h2 className="font-display text-lg font-semibold">Preview</h2>
        <div className="flex gap-1">
          {preview.state === "ready" ? (
            <Button asChild variant="ghost" size="sm">
              <a href={preview.url} target="_blank" rel="noreferrer">
                <Maximize2 /> Full size
              </a>
            </Button>
          ) : null}
          <Button asChild variant="ghost" size="sm">
            <a href={doc.link} target="_blank" rel="noreferrer">
              <ExternalLink /> Open in Drive
            </a>
          </Button>
        </div>
      </div>
      <div className="flex h-[70vh] items-center justify-center bg-muted/50">
        {preview.state === "ready" ? (
          preview.isImage ? (
            <img src={preview.url} alt={doc.name} className="max-h-full max-w-full object-contain" />
          ) : (
            <iframe src={preview.url} title={doc.name} className="size-full border-0 bg-white scheme-light" />
          )
        ) : preview.state === "loading" ? (
          <p role="status" className="animate-pulse text-sm text-muted-foreground">
            {doc.previewKind === "convert" ? "Converting the file for preview…" : "Loading preview…"}
          </p>
        ) : (
          <EmptyState title={preview.state === "error" ? "The preview didn’t load" : "No preview for this file type"}>
            Open the file in Google Drive to read it.
          </EmptyState>
        )}
      </div>
      {doc.previewKind === "convert" && preview.state === "ready" ? (
        <p className="border-t px-5 py-2.5 text-[13px] text-muted-foreground">
          Shown as a PDF, so the layout may differ slightly from the original.
        </p>
      ) : null}
    </Panel>
  );
}

function RejectDialog({ open, onClose, onReject, busy }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            onReject(reason.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>Reject this document?</DialogTitle>
            <DialogDescription>Your reason is added to the comments so the office knows what to fix.</DialogDescription>
          </DialogHeader>
          <Field label="What needs to change?" htmlFor="reject-reason">
            <Textarea
              id="reject-reason"
              required
              rows={3}
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={busy}>
              {busy ? "Rejecting…" : "Reject document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ id }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const { data: doc, error, loading, setData: setDoc, reload } = useResource(`/api/drive/${id}`);
  const thread = useResource(`/api/drive/${id}/comments`);
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const comments = thread.data?.comments ?? [];
  const pictures = thread.data?.pictures ?? {};

  const addComment = async (message) => {
    const { picture, ...row } = await api(`/api/drive/${id}/comments`, { method: "POST", body: { text: message } });
    thread.setData((t) => ({
      comments: [...(t?.comments ?? []), row],
      pictures: picture ? { ...t?.pictures, [row.authorId]: picture } : (t?.pictures ?? {}),
    }));
  };

  const decide = async (status, reason) => {
    setSaving(true);
    try {
      const data = await api(`/api/drive/${id}/status`, { method: "PATCH", body: { status } });
      setDoc((d) => ({ ...d, status: data.status, reviewedBy: data.reviewedBy, reviewedAt: data.reviewedAt }));
      setRejecting(false);
      toast(status === "Pending" ? "Moved back to review" : `Document ${status.toLowerCase()}`);
      if (reason) await addComment(reason);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setPosting(true);
    try {
      await addComment(text.trim());
      setText("");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  const deleteComment = async (c) => {
    if (!(await confirm({ title: "Delete this comment?", description: "It will be removed for everyone.", action: "Delete comment" })))
      return;
    try {
      await api(`/api/drive/${id}/comments/${c.id}`, { method: "DELETE" });
      thread.setData((t) => ({ ...t, comments: t.comments.filter((x) => x.id !== c.id) }));
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this document?",
      description: `“${doc.name}” and its comments will be removed here and from Google Drive. This can’t be undone.`,
      action: "Delete document",
    });
    if (!ok) return;
    try {
      await api(`/api/drive/${id}`, { method: "DELETE" });
      toast("Document deleted");
      navigate("/documents", { replace: true });
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const back = (
    <Link to="/documents" className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden="true" className="size-4" /> All documents
    </Link>
  );

  if (loading)
    return (
      <>
        {back}
        <Skeleton className="h-10 w-2/3" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-[70vh]" />
          <Skeleton className="h-80" />
        </div>
      </>
    );
  if (!doc)
    return (
      <>
        {back}
        <ErrorNote error={error} onRetry={reload} />
      </>
    );

  return (
    <>
      {back}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <FileIcon name={doc.name} className="mt-1 size-7" />
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight font-semibold wrap-anywhere sm:text-3xl">{doc.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
              <Avatar name={doc.uploader} src={doc.uploaderPicture} className="size-5 text-[10px]" />
              {doc.uploader} from {officeShort(doc.office)}, {timeAgo(doc.modifiedAt)}
            </p>
          </div>
        </div>
        {doc.canDelete ? (
          <Button variant="outline" onClick={remove}>
            <Trash2 /> Delete
          </Button>
        ) : null}
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Preview doc={doc} />

        <div className="space-y-6">
          <Panel className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">Review</h2>
              <StatusBadge status={doc.status} />
            </div>
            {doc.reviewedBy && doc.status !== "Pending" ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {doc.status} by {doc.reviewedBy}
                {doc.reviewedAt ? ` on ${dateTime(doc.reviewedAt)}` : ""}
              </p>
            ) : null}
            {doc.canReview ? (
              doc.status === "Pending" ? (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button disabled={saving} onClick={() => decide("Approved")}>
                    <Check /> Approve
                  </Button>
                  <Button variant="outline" disabled={saving} onClick={() => setRejecting(true)}>
                    <X /> Reject
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="mt-4 w-full" disabled={saving} onClick={() => decide("Pending")}>
                  Move back to review
                </Button>
              )
            ) : doc.status === "Pending" ? (
              <p className="mt-2 text-sm text-muted-foreground">An admin will approve or reject this file.</p>
            ) : null}

            {doc.request || doc.notes ? (
              <dl className="mt-5 space-y-3 border-t pt-4 text-sm">
                {doc.request ? (
                  <div>
                    <dt className="text-muted-foreground">Answers the request</dt>
                    <dd className="mt-0.5 font-medium wrap-break-word">{doc.request.title}</dd>
                    {doc.request.note ? <dd className="mt-0.5 whitespace-pre-wrap">{doc.request.note}</dd> : null}
                  </div>
                ) : null}
                {doc.notes ? (
                  <div>
                    <dt className="text-muted-foreground">Note from the uploader</dt>
                    <dd className="mt-0.5 wrap-break-word whitespace-pre-wrap">{doc.notes}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </Panel>

          <Panel>
            <h2 className="border-b px-5 py-4 font-display text-lg font-semibold">Comments</h2>
            {comments.length ? (
              <ul className="max-h-[45vh] space-y-5 overflow-y-auto p-5">
                {comments.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <Avatar name={c.name} src={pictures[c.authorId]} />
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <p>
                          <span className="font-semibold">{c.name}</span>{" "}
                          <span className="text-[13px] text-muted-foreground">{timeAgo(c.time)}</span>
                        </p>
                        {c.canDelete ? (
                          <button
                            type="button"
                            onClick={() => deleteComment(c)}
                            aria-label="Delete comment"
                            className="-m-1 rounded p-1.5 text-muted-foreground hover:text-rejected"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-0.5 wrap-break-word whitespace-pre-wrap">{c.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pt-5 text-sm text-muted-foreground">
                {thread.loading ? "Loading comments…" : "No comments yet."}
              </p>
            )}
            {doc.canComment ? (
              <form onSubmit={postComment} className="space-y-2 p-5">
                <Textarea
                  aria-label="Write a comment"
                  placeholder="Write a comment…"
                  rows={2}
                  maxLength={2000}
                  className="min-h-16"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) postComment(e);
                  }}
                />
                <Button type="submit" size="sm" disabled={posting || !text.trim()}>
                  {posting ? "Posting…" : `Comment as ${(user.name || user.email).split(/[\s@]/)[0]}`}
                </Button>
              </form>
            ) : (
              <p className="p-5 pt-3 text-sm text-muted-foreground">Only admins and the uploader can comment.</p>
            )}
          </Panel>
        </div>
      </div>

      <RejectDialog
        key={rejecting}
        open={rejecting}
        busy={saving}
        onClose={() => setRejecting(false)}
        onReject={(reason) => decide("Rejected", reason)}
      />
    </>
  );
}

export default function DocumentDetail() {
  const { id } = useParams();
  return <Detail key={id} id={id} />;
}
