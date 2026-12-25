import { useDeferredValue, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, ClipboardList, Megaphone, Search, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FileIcon } from "@/components/common";
import { useResource } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { officeShort } from "@/lib/offices";
import { useAuth } from "@/lib/authContext";
import { cn } from "@/lib/utils";

const EMPTY = [];

function SearchPanel({ onClose }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const docs = useResource("/api/drive/shared");
  const requests = useResource("/api/requests");
  const posts = useResource("/api/announcements");
  const events = useResource("/api/schedule");
  const people = useResource(user?.role === "admin" ? "/api/users" : null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const q = useDeferredValue(query).trim().toLowerCase();

  const has = (...fields) => fields.some((f) => f?.toLowerCase().includes(q));
  const results = q
    ? [
        ...(docs.data ?? EMPTY)
          .filter((d) => has(d.name, d.office, d.uploader))
          .slice(0, 5)
          .map((d) => ({
            key: `d${d.id}`,
            to: `/documents/${d.id}`,
            title: d.name,
            detail: `Document from ${officeShort(d.office)}`,
            icon: <FileIcon name={d.name} />,
          })),
        ...(requests.data ?? EMPTY)
          .filter((r) => has(r.title, r.note, r.office))
          .slice(0, 4)
          .map((r) => ({
            key: `r${r.id}`,
            to: `/documents?tab=requests&office=${encodeURIComponent(r.office)}&q=${encodeURIComponent(r.title)}`,
            title: r.title,
            detail: `Request to ${officeShort(r.office)}`,
            icon: <ClipboardList aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.6} />,
          })),
        ...(posts.data ?? EMPTY)
          .filter((a) => has(a.title, a.body, a.office))
          .slice(0, 4)
          .map((a) => ({
            key: `a${a.id}`,
            to: `/announcements/${a.id}`,
            title: a.title,
            detail: `Announcement, ${a.date}`,
            icon: <Megaphone aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.6} />,
          })),
        ...(events.data ?? EMPTY)
          .filter((e) => has(e.title, e.description, e.category))
          .slice(0, 4)
          .map((e) => ({
            key: `e${e.id}`,
            to: `/schedule?event=${e.id}`,
            title: e.title,
            detail: `Event, ${dateTime(e.startTime)}`,
            icon: <Calendar aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.6} />,
          })),
        ...(people.data ?? EMPTY)
          .filter((person) => has(person.name, person.email, person.office, person.role))
          .slice(0, 5)
          .map((person) => ({
            key: `u${person.id}`,
            to: `/settings?tab=users&q=${encodeURIComponent(person.name || person.email)}`,
            title: person.name || person.email,
            detail: `${officeShort(person.office)} · ${person.role}`,
            icon: <UserRound aria-hidden="true" className="size-5 text-muted-foreground" strokeWidth={1.6} />,
          })),
      ]
    : EMPTY;

  const open = (r) => {
    onClose();
    navigate(r.to);
  };
  const onKeyDown = (e) => {
    if (!results.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter") {
      open(results[Math.min(active, results.length - 1)]);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <input
          type="text"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={results.length ? `result-${active}` : undefined}
          aria-label="Search the portal"
          autoComplete="off"
          placeholder="Search documents, requests, announcements, events…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent pr-8 outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div id="search-results" role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto p-2">
        {results.map((r, i) => (
          <button
            key={r.key}
            id={`result-${i}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => open(r)}
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left",
              i === active && "bg-accent",
            )}
          >
            {r.icon}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{r.title}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{r.detail}</span>
            </span>
          </button>
        ))}
        {results.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            {q
              ? `Nothing matches “${query.trim()}”. Try an office name or a shorter word.`
              : "Type a file name, person, office, or announcement."}
          </p>
        ) : null}
      </div>
    </>
  );
}

export default function GlobalSearch({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Search the portal</DialogTitle>
        <DialogDescription className="sr-only">
          Use the arrow keys to move through results and Enter to open one.
        </DialogDescription>
        <SearchPanel onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
