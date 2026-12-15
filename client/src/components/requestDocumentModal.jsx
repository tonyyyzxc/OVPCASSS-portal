import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote, Field, Skeleton } from "@/components/common";
import { api, useResource } from "@/lib/api";
import { dayKey, plural } from "@/lib/format";
import { officeName, officeShort } from "@/lib/offices";

function RequestForm({ onClose, onCreated }) {
  const offices = useResource("/api/requests/offices");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const list = offices.data ?? [];
  const allSelected = list.length > 0 && selected.length === list.length;
  const toggle = (value) =>
    setSelected((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

  const submit = async (e) => {
    e.preventDefault();
    if (selected.length === 0) return setError("Choose at least one office.");
    setBusy(true);
    setError("");
    try {
      onCreated(
        await api("/api/requests", {
          method: "POST",
          body: { title: title.trim(), note: note.trim(), dueDate, offices: selected },
        }),
      );
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Request document</DialogTitle>
        <DialogDescription>Each office you choose gets its own request to answer.</DialogDescription>
      </DialogHeader>

      <ErrorNote error={error || offices.error} />

      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field label="Document needed" htmlFor="request-title">
          <Input
            id="request-title"
            required
            maxLength={200}
            autoComplete="off"
            placeholder="Monthly accomplishment report"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label="Due date (optional)" htmlFor="request-due">
          <Input id="request-due" type="date" min={dayKey()} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
      </div>

      <fieldset>
        <div className="mb-1.5 flex items-baseline justify-between">
          <legend className="text-sm font-medium">Offices</legend>
          {list.length > 1 ? (
            <button
              type="button"
              onClick={() => setSelected(allSelected ? [] : list.map((o) => o.value))}
              className="text-sm font-medium text-info hover:underline"
            >
              {allSelected ? "Clear all" : "Select all"}
            </button>
          ) : null}
        </div>
        <div className="max-h-52 divide-y overflow-y-auto overscroll-contain rounded-md border border-input">
          {offices.loading ? (
            <Skeleton className="m-3 h-8" />
          ) : list.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground">
              No office has an account yet. Add users in Settings first.
            </p>
          ) : (
            list.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/60">
                <input
                  type="checkbox"
                  checked={selected.includes(o.value)}
                  onChange={() => toggle(o.value)}
                  className="size-4 shrink-0 accent-[var(--color-primary)]"
                />
                <span className="min-w-0">
                  <span className="block font-medium">{officeShort(o.value)}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{officeName(o.value)}</span>
                </span>
                <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">
                  {plural(o.members.length, "person", "people")}
                </span>
              </label>
            ))
          )}
        </div>
      </fieldset>

      <Field label="Instructions (optional)" htmlFor="request-note">
        <Textarea
          id="request-note"
          rows={2}
          maxLength={1000}
          placeholder="What should the office include?"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : selected.length > 1 ? `Send ${selected.length} requests` : "Send request"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function RequestDocumentModal({ open, onClose, onCreated }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-xl">
        <RequestForm onClose={onClose} onCreated={onCreated} />
      </DialogContent>
    </Dialog>
  );
}
