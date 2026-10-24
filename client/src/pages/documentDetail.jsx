import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "motion/react";
import { FadeIn, Skeleton, StreakBar } from "../components/loading";
import {
  ArrowLeft,
  Check,
  X,
  ExternalLink,
  Maximize2,
  Trash2,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

const getSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
};

const toolButton =
  "flex items-center gap-1.5 border border-black/10 text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-black/5";

// Profile photo, or the person's initials if they have none (or it fails to load).
function Avatar({ name, src, small }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`${small ? "w-5 h-5 text-[10px]" : "w-8 h-8 text-xs"} rounded-full bg-black/5 flex items-center justify-center font-semibold text-black/70 shrink-0 overflow-hidden`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = getSavedUser();

  const [doc, setDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // state: "loading" | "ready" | "error" | "none"
  const [preview, setPreview] = useState({
    state: "loading",
    url: "",
    isImage: false,
    docId: "",
  });

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [pictures, setPictures] = useState({}); // author id -> photo

  const goBack = () =>
    window.history.length > 1 ? navigate(-1) : navigate("/documents");

  // Load the document and its comments
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    (async () => {
      setError("");
      try {
        const [docRes, commentsRes] = await Promise.all([
          fetch(`${API_URL}/api/drive/${id}`, {
            headers: authHeaders(),
            signal,
          }),
          fetch(`${API_URL}/api/drive/${id}/comments`, {
            headers: authHeaders(),
            signal,
          }),
        ]);

        if (docRes.status === 404) throw new Error("Document not found");
        if (docRes.status === 503)
          throw new Error("The shared drive isn't connected right now");
        if (!docRes.ok) throw new Error("Failed to load document");

        setDoc(await docRes.json());
        if (commentsRes.ok) {
          const body = await commentsRes.json();
          setComments(body.comments || []);
          setPictures(body.pictures || {});
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message);
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    })();

    return () => controller.abort();
  }, [id]);

  // Load the preview file (PDF / image / text, or Office converted to PDF)
  const docId = doc?.id;
  const previewKind = doc?.previewKind;
  const currentPreview = preview.docId === docId
    ? preview
    : { state: "loading", url: "", isImage: false };
  const previewState = previewKind === "none" ? "none" : currentPreview.state;
  useEffect(() => {
    if (!docId) return;
    if (previewKind === "none") return;

    const controller = new AbortController();
    let objectUrl = "";

    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/drive/${docId}/preview`, {
          headers: authHeaders(),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Preview failed");
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        setPreview({
          state: "ready",
          url: objectUrl,
          isImage: blob.type.startsWith("image/"),
          docId,
        });
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setPreview({ state: "error", url: "", isImage: false, docId });
      }
    })();

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [docId, previewKind]);

  const updateStatus = async (next) => {
    if (!doc || doc.status === next) return;
    setIsSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/drive/${id}/status`, {
        method: "PATCH",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      setDoc((d) => ({
        ...d,
        status: data.status,
        reviewedBy: data.reviewedBy,
        reviewedAt: data.reviewedAt,
      }));
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePostComment = async () => {
    const text = newComment.trim();
    if (!text || isPosting) return;
    setIsPosting(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/drive/${id}/comments`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not post comment");
      const { picture, ...row } = data;
      setComments((prev) => [...prev, row]);
      if (picture)
        setPictures((prev) => ({ ...prev, [row.authorId]: picture }));
      setNewComment("");
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsPosting(false);
    }
  };

  const handleDeleteComment = async (comment) => {
    if (!window.confirm("Delete this comment?")) return;
    setDeletingId(comment.id);
    setError("");
    try {
      const res = await fetch(
        `${API_URL}/api/drive/${id}/comments/${comment.id}`,
        { method: "DELETE", headers: authHeaders() },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete comment");
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setDeletingId("");
    }
  };

  const backButton = (
    <button
      onClick={goBack}
      className="flex items-center gap-1.5 text-sm text-black/60 hover:text-black w-fit"
    >
      <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
      Back to documents
    </button>
  );

  if (isLoading) {
    return (
      <MotionConfig reducedMotion="user">
      <div className="flex flex-col gap-6">
        {backButton}
        <p role="status" className="sr-only">Loading...</p>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start"><div className="flex flex-col gap-6"><Skeleton className="h-48 w-full" /><Skeleton className="h-[70vh] w-full" /></div><Skeleton className="h-96 w-full" /></div>
        <AnimatePresence><StreakBar /></AnimatePresence>
      </div>
      </MotionConfig>
    );
  }

  if (!doc) {
    return (
      <div className="flex flex-col gap-6">
        {backButton}
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg w-fit">
          {error || "Document not found"}
        </p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-6">
      {backButton}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg w-fit">
          {error}
        </p>
      )}

      <FadeIn from="bottom" delay={0.3}><div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left: file info + preview */}
        <div className="flex flex-col gap-6 min-w-0">
          <div className="bg-white border border-black/10 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <span className="text-green-600 text-lg mt-0.5">▲</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-black wrap-break-word min-w-0">
                    {doc.name}
                  </p>
                  <span className="text-sm text-black/50 shrink-0">
                    {doc.date}
                  </span>
                </div>
                <p className="text-sm text-black/50 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span>Uploaded by</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar
                      small
                      name={doc.uploader}
                      src={doc.uploaderPicture}
                    />
                    {doc.uploader}
                  </span>
                  <span className="text-xs bg-black/5 text-black/50 px-1.5 py-0.5 rounded">
                    {doc.office}
                  </span>
                </p>

                <span
                  className={`inline-block text-xs font-medium px-2 py-1 rounded-full mt-3 ${statusStyles[doc.status] ?? ""}`}
                >
                  {doc.status}
                </span>
              </div>
            </div>

            {doc.request && (
              <div className="mt-4 pt-4 border-t border-black/10">
                <p className="text-xs font-medium text-black/40 mb-1">
                  Requested document
                </p>
                <p className="text-sm font-medium text-black">
                  {doc.request.title}
                </p>
                {doc.request.note && (
                  <p className="text-sm text-black/70 whitespace-pre-wrap wrap-break-word mt-0.5">
                    {doc.request.note}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-black/10">
              <p className="text-xs font-medium text-black/40 mb-1">
                Note from uploader
              </p>
              {doc.notes ? (
                <p className="text-sm text-black/70 whitespace-pre-wrap wrap-break-word">
                  {doc.notes}
                </p>
              ) : (
                <p className="text-sm text-black/40">No note attached.</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-black/10 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-black/10">
              <span className="text-sm font-medium text-black">Preview</span>
              <div className="flex items-center gap-2 shrink-0">
                {previewState === "ready" && (
                  <a
                    href={currentPreview.url}
                    target="_blank"
                    rel="noreferrer"
                    className={toolButton}
                  >
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Open in new tab
                  </a>
                )}
                <a
                  href={doc.link}
                  target="_blank"
                  rel="noreferrer"
                  className={toolButton}
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Open in Drive
                </a>
              </div>
            </div>

            <div className="h-[70vh] flex items-center justify-center bg-black/2">
              {previewState === "loading" && (
                <div className="flex flex-col items-center gap-3 text-sm text-black/40">
                  <div className="w-6 h-6 rounded-full border-2 border-black/20 border-t-black/60 animate-spin" />
                  {doc.previewKind === "convert"
                    ? "Preparing preview…"
                    : "Loading preview…"}
                </div>
              )}

              {previewState === "ready" &&
                (currentPreview.isImage ? (
                  <img
                    src={currentPreview.url}
                    alt={doc.name}
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <iframe
                    src={currentPreview.url}
                    title={doc.name}
                    className="w-full h-full border-0"
                  />
                ))}

              {(previewState === "none" || previewState === "error") && (
                <div className="flex flex-col items-center text-center px-6">
                  <div className="w-10 h-12 border-2 border-black/20 rounded-sm mb-4" />
                  <p className="text-sm text-black/40">
                    {previewState === "error"
                      ? "Couldn't load the preview. Open the file in Google Drive instead."
                      : "No preview for this file type. Open the file in Google Drive to view it."}
                  </p>
                </div>
              )}
            </div>

            {doc.previewKind === "convert" && previewState === "ready" && (
              <p className="text-xs text-black/40 px-4 py-2 border-t border-black/10">
                This preview is converted to PDF, so the layout may differ
                slightly from the original file.
              </p>
            )}
          </div>
        </div>

        {/* Right: decision + comments */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-0">
          <div className="bg-white border border-black/10 rounded-xl p-5">
            <p className="font-medium text-black mb-3">Review</p>

            {doc.canReview ? (
              <>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateStatus("Approved")}
                    disabled={isSaving || doc.status === "Approved"}
                    className="flex-1 flex items-center justify-center gap-1.5 border border-green-200 text-green-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4" strokeWidth={2} />
                    Approve
                  </button>
                  <button
                    onClick={() => updateStatus("Rejected")}
                    disabled={isSaving || doc.status === "Rejected"}
                    className="flex-1 flex items-center justify-center gap-1.5 border border-red-200 text-red-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-4 h-4" strokeWidth={2} />
                    Reject
                  </button>
                </div>
                {doc.status !== "Pending" && (
                  <button
                    onClick={() => updateStatus("Pending")}
                    disabled={isSaving}
                    className="mt-2 text-xs text-black/50 hover:text-black underline disabled:opacity-50"
                  >
                    Move back to pending
                  </button>
                )}
              </>
            ) : (
              <p className="text-sm text-black/50">
                Only admins can approve or reject documents.
              </p>
            )}

            {doc.reviewedBy && doc.status !== "Pending" && (
              <p className="text-xs text-black/50 mt-3">
                {doc.status} by {doc.reviewedBy}
                {doc.reviewedAt ? ` · ${fmtTime(doc.reviewedAt)}` : ""}
              </p>
            )}
          </div>

          <div className="bg-white border border-black/10 rounded-xl p-5">
            <p className="font-medium text-black mb-4">
              Comments <span className="text-black/40">{comments.length}</span>
            </p>

            <div className="flex flex-col gap-4 mb-4 max-h-[40vh] overflow-y-auto">
              {comments.length === 0 && (
                <p className="text-sm text-black/40">No comments yet.</p>
              )}
              {comments.map((c) => (
                <div key={c.id} className="flex items-start gap-3">
                  <div className="mt-2">
                    <Avatar name={c.name} src={pictures[c.authorId]} />
                  </div>
                  <div className="flex-1 min-w-0 bg-black/2 rounded-lg pr-3 py-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                      <span className="text-sm font-medium text-black">
                        {c.name}
                      </span>
                      {c.office && (
                        <span className="text-xs bg-black/5 text-black/50 px-1.5 py-0.5 rounded">
                          {c.office}
                        </span>
                      )}
                      <span className="text-xs text-black/40">
                        {fmtTime(c.time)}
                      </span>
                      {c.canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c)}
                          disabled={deletingId === c.id}
                          className="ml-auto text-black/40 hover:text-red-600 disabled:opacity-50"
                          aria-label="Delete comment"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-black/70 whitespace-pre-wrap wrap-break-word">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {doc.canComment ? (
              <div className="flex items-center gap-2">
                <Avatar name={me.name || me.email} src={me.picture} />
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handlePostComment()}
                  placeholder="Write a comment..."
                  maxLength={2000}
                  className="flex-1 min-w-0 border border-black/10 rounded-lg px-3 h-10 text-sm outline-none"
                />
                <button
                  onClick={handlePostComment}
                  disabled={isPosting || !newComment.trim()}
                  className="bg-blue-600 text-white text-sm font-medium px-4 h-10 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Post
                </button>
              </div>
            ) : (
              <p className="text-xs text-black/40">
                Only admins and the uploader can comment.
              </p>
            )}
          </div>
        </div>
      </div></FadeIn>
    </div>
    </MotionConfig>
  );
}
