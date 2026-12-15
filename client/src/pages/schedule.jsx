import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarSync, ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, ErrorNote, PageHeader, Panel, SearchField, Segments, SkeletonRows } from "@/components/common";
import EventDialog from "@/components/eventDialog";
import OfficeSelect from "@/components/officeSelect";
import { api, API_URL, useResource } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import {
  addDays,
  daysBetween,
  defaultStart,
  eventsOn,
  isSameDay,
  layOutDay,
  startOfDay,
  startOfWeek,
} from "@/lib/calendar";
import { eventColor } from "@/lib/eventOptions";
import { useFeedback } from "@/lib/feedbackContext";
import { dayKey, longDay, plural, shortDate, time } from "@/lib/format";
import { OFFICES, officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const EMPTY = [];
const HOUR = 52; // height of one hour in the week and day views, in px
const hours = Array.from({ length: 24 }, (_, h) => h);
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const views = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "day", label: "Day" },
  { value: "list", label: "List" },
];

const heading = (view, date) => {
  if (view === "day") return longDay(date);
  if (view === "week") {
    const from = startOfWeek(date);
    return `${shortDate(from)} to ${shortDate(addDays(from, 6))}`;
  }
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
};

function MonthView({ date, events, canMove, onOpen, onCreate, onShowDay, onMove }) {
  const [dragged, setDragged] = useState(null);
  const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1));
  const inMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const weeks = Math.ceil((daysBetween(first, inMonth) + 1) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i));

  return (
    <Panel className="overflow-hidden">
      <div aria-hidden="true" className="grid grid-cols-7 border-b text-center text-[13px] font-medium text-muted-foreground">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-2.5">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px bg-border">
        {days.map((day) => {
          const list = eventsOn(events, day).sort((a, b) => a.start - b.start);
          const today = isSameDay(day, new Date());
          const outside = day.getMonth() !== date.getMonth();
          return (
            <div
              key={dayKey(day)}
              onDragOver={(e) => dragged && e.preventDefault()}
              onDrop={() => {
                if (dragged) onMove(dragged, day);
                setDragged(null);
              }}
              className={cn("group min-h-20 min-w-0 bg-card p-1 sm:min-h-29 sm:p-1.5", outside && "bg-background")}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onShowDay(day)}
                  aria-label={`Show ${longDay(day)}, ${plural(list.length, "event")}`}
                  className={cn(
                    "flex size-7 items-center justify-center rounded text-sm tabular-nums hover:bg-muted",
                    outside && "text-muted-foreground",
                    today && "bg-marigold font-bold text-navy hover:bg-marigold",
                  )}
                >
                  {day.getDate()}
                </button>
                <button
                  type="button"
                  onClick={() => onCreate(day)}
                  aria-label={`Add event on ${longDay(day)}`}
                  className="hidden size-7 items-center justify-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 sm:flex"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              {/* Phones show a bar per event; tapping the date opens the day. */}
              <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                {list.slice(0, 4).map((e) => (
                  <span key={e.id} aria-hidden="true" className={cn("h-1.5 w-full rounded-sm", eventColor(e.color).solid)} />
                ))}
              </div>
              <div className="mt-1 hidden space-y-1 sm:block">
                {list.slice(0, 3).map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    draggable={canMove(e)}
                    onDragStart={() => setDragged(e)}
                    onDragEnd={() => setDragged(null)}
                    onClick={() => onOpen(e)}
                    title={`${e.title}, ${time(e.start)} to ${time(e.end)}, ${officeShort(e.category)}`}
                    className={cn("block w-full truncate rounded-sm border-l-3 px-1.5 py-0.5 text-left text-[13px]", eventColor(e.color).chip)}
                  >
                    {e.title}
                  </button>
                ))}
                {list.length > 3 ? (
                  <button type="button" onClick={() => onShowDay(day)} className="px-1.5 text-[13px] text-muted-foreground hover:underline">
                    {list.length - 3} more
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// Week and day views: the same hour grid with seven columns or one.
function TimeGrid({ days, events, canMove, onOpen, onCreate, onShowDay, onMove }) {
  const scrollRef = useRef(null);
  const [dragged, setDragged] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const columns = { gridTemplateColumns: `4rem repeat(${days.length}, minmax(${days.length > 1 ? "6.5rem" : "0"}, 1fr))` };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 7 * HOUR;
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Panel className="overflow-hidden">
      <div ref={scrollRef} className="max-h-[68vh] overflow-auto">
        {days.length > 1 ? (
          <div className="sticky top-0 z-20 grid min-w-max border-b bg-card" style={columns}>
            <span />
            {days.map((day) => (
              <button
                key={dayKey(day)}
                type="button"
                onClick={() => onShowDay(day)}
                className="flex items-center justify-center gap-2 py-2.5 text-sm text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2"
              >
                {day.toLocaleDateString("en-US", { weekday: "short" })}
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded font-semibold text-foreground tabular-nums",
                    isSameDay(day, now) && "bg-marigold text-navy",
                  )}
                >
                  {day.getDate()}
                </span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="grid min-w-max" style={columns}>
          <div aria-hidden="true">
            {hours.map((h) => (
              <div key={h} style={{ height: HOUR }} className="relative pr-2 text-right text-xs text-muted-foreground tabular-nums">
                {h ? <span className="absolute -top-2 right-2">{hourLabel(h)}</span> : null}
              </div>
            ))}
          </div>
          {days.map((day) => (
            <div key={dayKey(day)} className="relative border-l">
              {hours.map((h) => {
                const slot = new Date(day);
                slot.setHours(h, 0, 0, 0);
                return (
                  <button
                    key={h}
                    type="button"
                    tabIndex={-1}
                    aria-label={`Add event on ${longDay(day)} at ${hourLabel(h)}`}
                    style={{ height: HOUR }}
                    onClick={() => onCreate(slot)}
                    onDragOver={(e) => dragged && e.preventDefault()}
                    onDrop={() => {
                      if (dragged) onMove(dragged, slot, true);
                      setDragged(null);
                    }}
                    className="block w-full border-b hover:bg-muted/60"
                  />
                );
              })}
              {layOutDay(eventsOn(events, day), day).map(({ event, top, height, col, cols }) => (
                <button
                  key={event.id}
                  type="button"
                  draggable={canMove(event)}
                  onDragStart={() => setDragged(event)}
                  onDragEnd={() => setDragged(null)}
                  onClick={() => onOpen(event)}
                  style={{
                    top: top * HOUR + 1,
                    height: height * HOUR - 3,
                    left: `calc(${(col / cols) * 100}% + 2px)`,
                    width: `calc(${100 / cols}% - 5px)`,
                  }}
                  className={cn(
                    "absolute flex flex-col overflow-hidden rounded-sm border-l-3 bg-card px-2 py-1 text-left text-[13px] leading-tight",
                    dragged && dragged.id !== event.id && "pointer-events-none",
                    eventColor(event.color).chip,
                  )}
                >
                  <span className="truncate font-semibold">{event.title}</span>
                  {height >= 0.8 ? (
                    <span className="truncate opacity-80">
                      {time(event.start)}, {officeShort(event.category)}
                    </span>
                  ) : null}
                </button>
              ))}
              {isSameDay(day, now) ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-rust"
                  style={{ top: (now.getHours() + now.getMinutes() / 60) * HOUR }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function ListView({ events, onOpen, filtered, onCreate }) {
  const [showPast, setShowPast] = useState(false);
  const today = startOfDay(new Date());
  const past = events.filter((e) => e.end < today).length;
  const shown = events.filter((e) => showPast || e.end >= today).sort((a, b) => a.start - b.start);
  const groups = Map.groupBy(shown, (e) => dayKey(e.start));

  return (
    <Panel>
      {past ? (
        <div className="border-b px-5 py-2">
          <Button variant="ghost" size="sm" className="-ml-3" onClick={() => setShowPast(!showPast)}>
            {showPast ? "Hide past events" : `Show ${plural(past, "past event")}`}
          </Button>
        </div>
      ) : null}
      {shown.length === 0 ? (
        <EmptyState
          title={filtered ? "No events match" : "Nothing coming up"}
          action={filtered ? null : <Button onClick={() => onCreate()}>Add event</Button>}
        >
          {filtered ? "Try another office or a shorter search." : "Add meetings, deadlines and activities for every office to see."}
        </EmptyState>
      ) : (
        <ol className="divide-y">
          {[...groups].map(([key, list]) => (
            <li key={key} className="grid gap-2 px-5 py-4 sm:grid-cols-[11rem_1fr]">
              <h2 className={cn("pt-2 text-sm font-semibold", key === dayKey() && "text-rust dark:text-marigold")}>
                {key === dayKey() ? "Today" : longDay(list[0].start)}
              </h2>
              <ul className="min-w-0 space-y-1">
                {list.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(e)}
                      className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-muted/60"
                    >
                      <span aria-hidden="true" className={cn("mt-1 h-4 w-1 shrink-0 rounded-sm", eventColor(e.color).solid)} />
                      <span className="w-18 shrink-0 text-sm leading-6 text-muted-foreground tabular-nums">{time(e.start)}</span>
                      <span className="min-w-0">
                        <span className="block font-medium wrap-break-word">{e.title}</span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {officeShort(e.category)}
                          {e.description ? `: ${e.description}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

// Admin menu for copying the schedule into one Google Calendar.
function CalendarSyncMenu() {
  const { toast } = useFeedback();
  const status = useResource("/api/schedule/google/status");
  const [syncing, setSyncing] = useState(false);
  const connected = status.data?.connected;
  const connect = () => window.location.assign(`${API_URL}/api/schedule/google/connect`);

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await api("/api/schedule/sync", { method: "POST" });
      if (r.failed) toast(`${plural(r.failed, "event")} didn’t sync. ${r.synced} did.`, "error");
      else toast(r.synced ? `${plural(r.synced, "event")} synced to Google Calendar` : "No events to sync yet");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSyncing(false);
    }
  };

  if (!connected)
    return (
      <Button variant="outline" onClick={connect} disabled={status.loading}>
        <CalendarSync /> Connect Google Calendar
      </Button>
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={syncing}>
          <RefreshCw className={cn(syncing && "animate-spin")} /> {syncing ? "Syncing…" : "Google Calendar"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <p className="truncate px-2 py-1.5 text-[13px] text-muted-foreground">
          {status.data.connection.connectedEmail}
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="py-2" onSelect={sync}>
          Sync schedule now
        </DropdownMenuItem>
        <DropdownMenuItem className="py-2" onSelect={connect}>
          Use another account
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const calendarResult = {
  complete: ["Google Calendar connected and schedule synced", "success"],
  partial: ["Google Calendar connected, but some events didn’t sync", "error"],
  failed: ["Google Calendar connected, but the schedule didn’t sync. Try syncing again.", "error"],
};

export default function Schedule() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user.role === "admin";
  const { data, loading, error, setData, reload } = useResource("/api/schedule");
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState(() => (window.matchMedia("(min-width: 40rem)").matches ? "month" : "list"));
  const [date, setDate] = useState(() => new Date());
  const [search, setSearch] = useState("");
  const [office, setOffice] = useState("all");
  const [draft, setDraft] = useState(null);

  const newDraft = (day, exact) => {
    const start = exact ? new Date(day) : defaultStart(day);
    return {
      start,
      end: new Date(start.getTime() + 3600000),
      category: user.office && OFFICES.some((o) => o.value === user.office) ? user.office : OFFICES[0].value,
      color: "blue",
    };
  };

  const events = useMemo(
    () => (data ?? EMPTY).map((e) => ({ ...e, start: new Date(e.startTime), end: new Date(e.endTime) })),
    [data],
  );
  const query = search.trim().toLowerCase();
  const shown = events.filter(
    (e) =>
      (office === "all" || e.category === office) &&
      (!query || [e.title, e.description, e.category, ...(e.tags ?? [])].some((f) => f?.toLowerCase().includes(query))),
  );

  // Links from the dashboard and search: ?new=1 adds an event, ?event=ID opens one.
  const linked = params.has("new") ? "new" : params.get("event");
  const linkedDraft = linked === "new" ? "new" : events.find((e) => e.id === linked);
  const [fallback] = useState(() => newDraft());
  const current = draft ?? (linkedDraft === "new" ? fallback : linkedDraft) ?? null;
  const close = () => {
    setDraft(null);
    if (linked) setParams({}, { replace: true });
  };

  const calendar = params.get("calendar");
  const sync = params.get("sync");
  useEffect(() => {
    if (!calendar) return;
    const [message, kind] =
      calendar === "connected" ? calendarResult[sync] ?? calendarResult.failed : ["Google Calendar didn’t connect. Try again.", "error"];
    toast(message, kind);
    setParams({}, { replace: true });
  }, [calendar, sync, toast, setParams]);

  const canMove = (e) => isAdmin || e.createdBy === user.id;

  const save = async (values) => {
    const body = {
      title: values.title,
      description: values.description,
      category: values.category,
      color: values.color,
      tags: values.tags,
      startTime: values.startTime,
      endTime: values.endTime,
    };
    const id = current.id;
    const saved = await api(`/api/schedule${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", body });
    setData((list) => (id ? list.map((e) => (e.id === id ? saved : e)) : [...(list ?? EMPTY), saved]));
    setDate(new Date(saved.startTime));
    close();
    toast(id ? "Changes saved" : "Event added");
  };

  const move = async (event, target, withTime) => {
    const start = new Date(target);
    if (!withTime) start.setHours(event.start.getHours(), event.start.getMinutes(), 0, 0);
    if (start.getTime() === event.start.getTime()) return;
    const before = data;
    const times = { startTime: start, endTime: new Date(start.getTime() + (event.end - event.start)) };
    setData((list) => list.map((e) => (e.id === event.id ? { ...e, ...times } : e)));
    try {
      await api(`/api/schedule/${event.id}`, { method: "PUT", body: { ...event, ...times } });
      toast(`Moved to ${shortDate(start)}, ${time(start)}`);
    } catch (err) {
      setData(before);
      toast(err.message, "error");
    }
  };

  const remove = async (event) => {
    const ok = await confirm({
      title: "Delete this event?",
      description: `“${event.title}” will be removed from everyone’s schedule.`,
      action: "Delete event",
    });
    if (!ok) return;
    try {
      await api(`/api/schedule/${event.id}`, { method: "DELETE" });
      setData((list) => list.filter((e) => e.id !== event.id));
      close();
      toast("Event deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const step = (n) =>
    setDate((d) => (view === "month" ? new Date(d.getFullYear(), d.getMonth() + n, 1) : addDays(d, view === "week" ? 7 * n : n)));
  const showDay = (day) => {
    setDate(day);
    setView("day");
  };
  const shared = {
    events: shown,
    canMove,
    onOpen: setDraft,
    onCreate: (day) => setDraft(newDraft(day, view === "week" || view === "day")),
    onShowDay: showDay,
    onMove: move,
  };

  return (
    <>
      <PageHeader title="Schedule" description="Meetings, deadlines and activities across the offices.">
        {isAdmin ? <CalendarSyncMenu /> : null}
        <Button onClick={() => setDraft(newDraft())}>
          <Plus /> Add event
        </Button>
      </PageHeader>

      <ErrorNote error={error} onRetry={reload} />

      <div className="flex flex-wrap items-center gap-3">
        <SearchField label="Search events" value={search} onChange={setSearch} />
        <OfficeSelect aria-label="Filter by office" allLabel="All offices" value={office} onChange={setOffice} className="w-40" />
        <Segments label="Calendar view" options={views} value={view} onChange={setView} />
      </div>

      {view === "list" ? null : (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label={`Previous ${view}`}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" onClick={() => step(1)} aria-label={`Next ${view}`}>
            <ChevronRight />
          </Button>
          <Button variant="outline" onClick={() => setDate(new Date())}>
            Today
          </Button>
          <h2 aria-live="polite" className="ml-2 font-display text-xl font-semibold">
            {heading(view, date)}
          </h2>
        </div>
      )}

      {loading ? (
        <Panel>
          <SkeletonRows rows={6} />
        </Panel>
      ) : view === "month" ? (
        <MonthView date={date} {...shared} />
      ) : view === "list" ? (
        <ListView events={shown} onOpen={setDraft} filtered={office !== "all" || !!query} onCreate={() => setDraft(newDraft())} />
      ) : (
        <TimeGrid
          key={view}
          days={view === "day" ? [startOfDay(date)] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i))}
          {...shared}
        />
      )}

      <EventDialog draft={current} open={!!current} user={user} onClose={close} onSave={save} onDelete={remove} />
    </>
  );
}
