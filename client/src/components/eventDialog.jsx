import { useState } from "react";
import { Trash2 } from "lucide-react";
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
import { ErrorNote, Field } from "@/components/common";
import OfficeSelect from "@/components/officeSelect";
import { isSameDay, toInput } from "@/lib/calendar";
import { EVENT_COLORS, EVENT_TAGS } from "@/lib/eventOptions";
import { dateTime, longDay, time } from "@/lib/format";
import { OFFICES, officeName } from "@/lib/offices";
import { cn } from "@/lib/utils";

function EventForm({ draft, user, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(() => ({
    title: draft.title ?? "",
    description: draft.description ?? "",
    start: toInput(draft.start),
    end: toInput(draft.end),
    category: draft.category,
    color: draft.color,
    tags: draft.tags ?? [],
  }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = !draft.id;
  const set = (changes) => setForm((f) => ({ ...f, ...changes }));

  // Moving the start keeps the event the same length.
  const setStart = (start) => {
    const before = new Date(form.start);
    const next = new Date(start);
    const length = new Date(form.end) - before;
    set(Number.isNaN(next.getTime()) || !(length > 0) ? { start } : { start, end: toInput(new Date(next.getTime() + length)) });
  };

  const submit = async (e) => {
    e.preventDefault();
    const startTime = new Date(form.start);
    const endTime = new Date(form.end);
    if (!(endTime > startTime)) return setError("The end has to be later than the start.");
    setBusy(true);
    setError("");
    try {
      await onSave({ ...form, title: form.title.trim(), startTime, endTime });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{isNew ? "Add event" : "Edit event"}</DialogTitle>
        <DialogDescription>Every office can see events on the schedule.</DialogDescription>
      </DialogHeader>
      <ErrorNote error={error} />
      <Field label="Title" htmlFor="event-title">
        <Input
          id="event-title"
          required
          maxLength={200}
          autoComplete="off"
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" htmlFor="event-start">
          <Input id="event-start" type="datetime-local" required value={form.start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="Ends" htmlFor="event-end">
          <Input
            id="event-end"
            type="datetime-local"
            required
            min={form.start}
            value={form.end}
            onChange={(e) => set({ end: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Office" htmlFor="event-office">
        <OfficeSelect
          id="event-office"
          value={form.category}
          onChange={(category) => set({ category })}
          offices={user.role === "admin" ? OFFICES : OFFICES.filter((o) => o.value === user.office)}
        />
      </Field>
      <Field label="Details (optional)" htmlFor="event-description">
        <Textarea
          id="event-description"
          rows={3}
          maxLength={2000}
          placeholder="Venue, who should attend, what to bring"
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Type (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {EVENT_TAGS.map((tag) => {
            const on = form.tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => set({ tags: on ? form.tags.filter((t) => t !== tag) : [...form.tags, tag] })}
                className={cn(
                  "h-8 rounded border px-3 text-sm transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-muted",
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Color</legend>
        <div className="flex flex-wrap gap-2.5">
          {Object.entries(EVENT_COLORS).map(([color, c]) => (
            <label key={color} title={c.name} className="relative size-8 cursor-pointer">
              <input
                type="radio"
                name="color"
                value={color}
                checked={form.color === color}
                onChange={() => set({ color })}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "block size-8 rounded ring-foreground ring-offset-2 ring-offset-popover peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring",
                  c.solid,
                )}
              />
              <span className="sr-only">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <DialogFooter>
        {isNew ? null : (
          <Button type="button" variant="ghost" className="text-rejected sm:mr-auto" onClick={onDelete}>
            <Trash2 /> Delete
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : isNew ? "Add event" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// Events made by someone else can be read but not changed.
function EventDetails({ event }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{event.title}</DialogTitle>
        <DialogDescription>
          {isSameDay(event.start, event.end)
            ? `${longDay(event.start)}, ${time(event.start)} to ${time(event.end)}`
            : `${dateTime(event.start)} to ${dateTime(event.end)}`}
        </DialogDescription>
      </DialogHeader>
      {event.description ? <p className="wrap-break-word whitespace-pre-wrap">{event.description}</p> : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 border-t pt-4 text-sm">
        <dt className="text-muted-foreground">Office</dt>
        <dd>{officeName(event.category)}</dd>
        <dt className="text-muted-foreground">Added by</dt>
        <dd>{event.createdByName}</dd>
        {event.tags?.length ? (
          <>
            <dt className="text-muted-foreground">Type</dt>
            <dd>{event.tags.join(", ")}</dd>
          </>
        ) : null}
      </dl>
    </>
  );
}

// `draft` is an event to open, or { start, end, category, color } for a new one.
export default function EventDialog({ draft, open, user, onClose, onSave, onDelete }) {
  const canEdit = !draft?.id || user.role === "admin" || draft.createdBy === user.id;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        {draft ? (
          canEdit ? (
            <EventForm
              key={draft.id ?? "new"}
              draft={draft}
              user={user}
              onClose={onClose}
              onSave={onSave}
              onDelete={() => onDelete(draft)}
            />
          ) : (
            <EventDetails event={draft} />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
