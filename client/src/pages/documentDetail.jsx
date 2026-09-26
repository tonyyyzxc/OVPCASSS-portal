import { useState } from "react";
import { ArrowLeft, Check, X, Link as LinkIcon } from "lucide-react";

const initialComments = [
  {
    id: 1,
    name: "James Ong",
    office: "Finance Office",
    time: "Oct 24, 2025 · 10:14 AM",
    text: "This version looks complete. The budget figures on page 3 match the Q3 actuals.",
  },
  {
    id: 2,
    name: "Luisa Reyes",
    office: "Registrar's Office",
    time: "Oct 24, 2025 · 11:02 AM",
    text: "Noted. I've cross-checked the enrollment numbers — all consistent with the master list.",
  },
  {
    id: 3,
    name: "Maria Cruz",
    office: "Registrar's Office",
    time: "Oct 24, 2025 · 11:45 AM",
    text: "Going ahead with review. Will post final decision by end of day.",
  },
];

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

function getInitials(name) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("");
}

export default function DocumentDetail() {
  const [status, setStatus] = useState("Pending");
  const [comments, setComments] = useState(initialComments);
  const [newComment, setNewComment] = useState("");

  const handlePostComment = () => {
    if (!newComment.trim()) return;
    setComments([
      ...comments,
      {
        id: comments.length + 1,
        name: "Maria Cruz",
        office: "Registrar's Office",
        time: "Just now",
        text: newComment.trim(),
      },
    ]);
    setNewComment("");
  };

  return (
    <div className="flex flex-col gap-6">
      <button className="flex items-center gap-1.5 text-sm text-black/60 hover:text-black w-fit">
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
        Back to documents
      </button>

      {/* Header card */}
      <div className="bg-white border border-black/10 rounded-xl p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <span className="text-green-600 text-lg mt-0.5">▲</span>
            <div>
              <p className="font-semibold text-black">
                SF-7 Form — Faculty Evaluation.pdf
              </p>
              <p className="text-sm text-black/50 mt-1">
                Office · Registrar's Office &nbsp;·&nbsp; Uploaded by · Luisa
                Reyes &nbsp;·&nbsp; Date · Oct 24, 2025
              </p>
              <span
                className={`inline-block text-xs font-medium px-2 py-1 rounded-full mt-3 ${statusStyles[status]}`}
              >
                {status}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setStatus("Approved")}
              className="flex items-center gap-1.5 border border-green-200 text-green-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-green-50"
            >
              <Check className="w-4 h-4" strokeWidth={2} />
              Approve
            </button>
            <button
              onClick={() => setStatus("Rejected")}
              className="flex items-center gap-1.5 border border-red-200 text-red-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-red-50"
            >
              <X className="w-4 h-4" strokeWidth={2} />
              Reject
            </button>
          </div>
        </div>
      </div>

      {/* File preview */}
      <div className="bg-white border border-black/10 rounded-xl flex flex-col items-center justify-center py-16">
        <div className="w-10 h-12 border-2 border-black/20 rounded-sm mb-4" />
        <p className="text-sm text-black/40 mb-4">
          File preview unavailable — open in Google Drive to view
        </p>
        <button className="flex items-center gap-2 border border-black/10 text-sm font-medium px-4 py-2 rounded-lg hover:bg-black/5">
          <LinkIcon className="w-4 h-4" strokeWidth={1.75} />
          Open in Drive
        </button>
      </div>

      {/* Comments */}
      <div className="bg-white border border-black/10 rounded-xl p-5">
        <p className="font-medium text-black mb-4">
          Comments <span className="text-black/40">{comments.length}</span>
        </p>

        <div className="flex flex-col gap-4 mb-4">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center text-xs font-semibold text-black/70 shrink-0">
                {getInitials(c.name)}
              </div>
              <div className="flex-1 bg-black/[0.02] rounded-lg px-3 py-2">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-black">
                    {c.name}
                  </span>
                  <span className="text-xs bg-black/5 text-black/50 px-1.5 py-0.5 rounded">
                    {c.office}
                  </span>
                  <span className="text-xs text-black/40">{c.time}</span>
                </div>
                <p className="text-sm text-black/70">{c.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center text-xs font-semibold text-black/70 shrink-0">
            MC
          </div>
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePostComment()}
            placeholder="Write a comment..."
            className="flex-1 border border-black/10 rounded-lg px-3 h-10 text-sm outline-none"
          />
          <button
            onClick={handlePostComment}
            className="bg-blue-600 text-white text-sm font-medium px-4 h-10 rounded-lg hover:bg-blue-700"
          >
            Post comment
          </button>
        </div>
      </div>
    </div>
  );
}
