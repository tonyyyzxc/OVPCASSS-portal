import { useState } from "react";
import { X, UploadCloud } from "lucide-react";

// The office comes from the logged-in account; it can't be chosen here.
// (The server enforces the same rule, so this is display only.)
const getUserOffice = () => {
  try {
    return JSON.parse(localStorage.getItem("user"))?.office?.trim() || "";
  } catch {
    return "";
  }
};

export default function UploadDocumentModal({
  isOpen,
  onClose,
  onUpload,
  requestTitle,
  requestNote,
}) {
  const [file, setFile] = useState(null);
  const office = getUserOffice() || "Unassigned";
  const [notes, setNotes] = useState("");

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!file) return;
    onUpload({
      file,
      name: file.name,
      office,
      notes,
      status: "Pending",
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });
    setFile(null);
    setNotes("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-9998 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-md p-6 border border-black/10 dark:border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-black dark:text-white">
            Upload document
          </h2>
          <button
            onClick={onClose}
            className="text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {requestTitle && (
          <div className="mb-4">
            <p className="text-sm text-black/60 dark:text-white/60">
              Requested:{" "}
              <span className="font-medium text-black dark:text-white">
                {requestTitle}
              </span>
            </p>
            {requestNote && (
              <p className="text-sm text-black/60 dark:text-white/60 mt-1 whitespace-pre-wrap wrap-break-word">
                {requestNote}
              </p>
            )}
          </div>
        )}

        <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-black/15 dark:border-white/15 rounded-lg py-8 mb-4 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <UploadCloud
            className="w-6 h-6 text-black/40 dark:text-white/40"
            strokeWidth={1.5}
          />
          <span className="text-sm text-black/60 dark:text-white/60">
            {file ? file.name : "Click to choose a file"}
          </span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
        </label>

        <label className="block text-sm font-medium text-black dark:text-white mb-1">
          Office
        </label>
        <div className="w-full border border-black/10 dark:border-white/10 rounded-lg px-3 h-10 text-sm flex items-center bg-black/5 dark:bg-white/5 text-black dark:text-white">
          {office}
        </div>
        <p className="text-xs text-black/50 dark:text-white/50 mt-1 mb-4">
          Documents are filed under your own office.
        </p>

        <label className="block text-sm font-medium text-black dark:text-white mb-1">
          Notes (optional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
          rows={2}
          className="w-full border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-sm mb-6 bg-white dark:bg-neutral-900 text-black dark:text-white outline-none resize-none"
          placeholder="Anything reviewers should know"
        />

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 border border-black/10 dark:border-white/10 text-black dark:text-white text-sm font-medium h-10 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!file}
            className="flex-1 bg-black text-white text-sm font-medium h-10 rounded-lg hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  );
}
