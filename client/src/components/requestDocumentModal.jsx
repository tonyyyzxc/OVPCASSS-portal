import { useState } from "react";
import { X } from "lucide-react";

// Admin form: ask one or more offices to upload a document.
export default function RequestDocumentModal({
  isOpen,
  onClose,
  onSubmit,
  offices,
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState([]);

  if (!isOpen) return null;

  const toggle = (value) =>
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );

  const canSubmit = title.trim() && selected.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({ title: title.trim(), note: note.trim(), offices: selected });
    setTitle("");
    setNote("");
    setSelected([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-9998 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-md p-6 border border-black/10 dark:border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-black dark:text-white">
            Request document
          </h2>
          <button
            onClick={onClose}
            className="text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <label className="block text-sm font-medium text-black dark:text-white mb-1">
          Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="e.g. Enrollment report"
          className="w-full border border-black/10 dark:border-white/10 rounded-lg px-3 h-10 text-sm mb-4 bg-white dark:bg-neutral-900 text-black dark:text-white outline-none"
        />

        <label className="block text-sm font-medium text-black dark:text-white mb-1">
          Offices
        </label>
        <div className="border border-black/10 dark:border-white/10 rounded-lg mb-4 max-h-44 overflow-y-auto">
          {offices.length === 0 && (
            <p className="px-3 py-2 text-sm text-black/50 dark:text-white/50">
              No offices yet. Set an office on an account first.
            </p>
          )}
          {offices.map((o) => (
            <label
              key={o.value}
              className="flex items-center gap-2 px-3 py-2 text-sm text-black dark:text-white cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
            >
              <input
                type="checkbox"
                checked={selected.includes(o.value)}
                onChange={() => toggle(o.value)}
              />
              <div className="min-w-0">
                <p>{o.label}</p>
                {o.members?.length > 0 && (
                  <p className="text-xs text-black/50 dark:text-white/50 truncate">
                    {o.members.map((m) => `${m.name} (${m.role})`).join(", ")}
                  </p>
                )}
              </div>
            </label>
          ))}
        </div>

        <label className="block text-sm font-medium text-black dark:text-white mb-1">
          Note (optional)
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          className="w-full border border-black/10 dark:border-white/10 rounded-lg px-3 py-2 text-sm mb-6 bg-white dark:bg-neutral-900 text-black dark:text-white outline-none resize-none"
          placeholder="What should the office include?"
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
            disabled={!canSubmit}
            className="flex-1 bg-black text-white text-sm font-medium h-10 rounded-lg hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send request
          </button>
        </div>
      </div>
    </div>
  );
}
