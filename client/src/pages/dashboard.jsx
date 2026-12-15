import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, ChevronRight, Pin, Send, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorNote, FileIcon, PageHeader, Panel, Skeleton, SkeletonRows, StatusBadge } from "@/components/common";
import { useResource } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { dueLabel, isOpenRequest, isOverdue, longDay, plainText, plural, time, timeAgo } from "@/lib/format";
import { OFFICES, officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const EMPTY = [];

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

const rowClass = "flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/60";

function PanelTitle({ children, to, linkText }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b px-5 py-4">
      <h2 className="font-display text-lg font-semibold">{children}</h2>
      {to ? (
        <Link to={to} className="shrink-0 text-sm font-medium text-info hover:underline">
          {linkText}
          <span className="sr-only">: {children}</span>
        </Link>
      ) : null}
    </div>
  );
}

// What this person has to act on: admins review files, offices send them.
function Attention({ isAdmin, docs, requests, driveOff }) {
  const reviews = isAdmin ? docs.filter((d) => d.status === "Pending") : EMPTY;
  const open = requests
    .filter(isAdmin ? isOverdue : isOpenRequest)
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const total = reviews.length + open.length;

  if (total === 0)
    return (
      <p className="px-5 py-8 text-muted-foreground">
        {driveOff
          ? "The shared drive isn’t connected, so new files can’t be listed here."
          : isAdmin
            ? "Nothing is waiting for your review, and no request is overdue."
            : "Your office has sent everything that was requested."}
      </p>
    );

  return (
    <ul className="divide-y">
      {open.slice(0, 5).map((r) => (
        <li key={r.id}>
          <Link to={`/documents?tab=requests&q=${encodeURIComponent(r.title)}`} className={rowClass}>
            <Upload aria-hidden="true" strokeWidth={1.6} className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.title}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {isAdmin ? `${officeShort(r.office)} hasn’t sent this yet` : `Requested by ${r.requestedBy}`}
              </span>
            </span>
            <span className={cn("shrink-0 text-sm", isOverdue(r) ? "font-semibold text-rejected" : "text-muted-foreground")}>
              {r.state === "Rejected" ? "Send a new version" : dueLabel(r.dueDate)}
            </span>
          </Link>
        </li>
      ))}
      {reviews.slice(0, 6).map((d) => (
        <li key={d.id}>
          <Link to={`/documents/${d.id}`} className={rowClass}>
            <FileIcon name={d.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{d.name}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {officeShort(d.office)} sent this {timeAgo(d.modifiedAt)}
              </span>
            </span>
            <StatusBadge status={d.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const parts = [
  { state: "Approved", color: "bg-approved", text: "approved" },
  { state: "Submitted", color: "bg-info", text: "in review" },
  { state: "Waiting", color: "bg-marigold", text: "waiting" },
  { state: "Rejected", color: "bg-rejected", text: "rejected" },
];

// One line per office: how far along its requested documents are.
function OfficeProgress({ offices, requests }) {
  return (
    <ul className="divide-y">
      {offices.map((o) => {
        const own = requests.filter((r) => r.office === o.value);
        const counts = parts
          .map((p) => ({ ...p, n: own.filter((r) => r.state === p.state).length }))
          .filter((p) => p.n);
        return (
          <li key={o.value}>
            <Link
              to={`/documents?tab=requests&office=${encodeURIComponent(o.value)}`}
              className={cn(rowClass, "flex-wrap gap-y-2 sm:flex-nowrap")}
            >
              <span className="w-full min-w-0 sm:w-56 sm:shrink-0">
                <span className="block font-medium">{o.short}</span>
                {o.short !== o.name && !o.name.startsWith(o.short) ? (
                  <span className="block truncate text-[13px] text-muted-foreground">{o.name}</span>
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-sm bg-muted">
                  {counts.map((p) => (
                    <span key={p.state} className={p.color} style={{ flexGrow: p.n }} />
                  ))}
                </span>
                <span className="mt-1.5 block text-[13px] text-muted-foreground">
                  {counts.length ? counts.map((p) => `${p.n} ${p.text}`).join(", ") : "No documents requested"}
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="hidden size-4 text-muted-foreground sm:block" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Agenda({ events }) {
  const [now] = useState(() => Date.now());
  const upcoming = events
    .filter((e) => new Date(e.endTime).getTime() >= now)
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    .slice(0, 5);
  if (!upcoming.length)
    return <p className="px-5 py-8 text-muted-foreground">No events are coming up.</p>;
  return (
    <ul className="divide-y">
      {upcoming.map((e) => {
        const start = new Date(e.startTime);
        return (
          <li key={e.id}>
            <Link to={`/schedule?event=${e.id}`} className={rowClass}>
              <time dateTime={e.startTime} className="w-10 shrink-0 text-center leading-none">
                <span className="block font-display text-2xl font-semibold tabular-nums">{start.getDate()}</span>
                <span className="mt-1 block text-[13px] text-muted-foreground">
                  {start.toLocaleDateString("en-US", { month: "short" })}
                </span>
              </time>
              <span className="min-w-0">
                <span className="block truncate font-medium">{e.title}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {start.toLocaleDateString("en-US", { weekday: "short" })} {time(start)}, {officeShort(e.category)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const docs = useResource("/api/drive/shared");
  const requests = useResource("/api/requests");
  const posts = useResource("/api/announcements");
  const events = useResource("/api/schedule");

  const driveOff = docs.error?.status === 503;
  const error = requests.error ?? posts.error ?? events.error ?? (driveOff ? null : docs.error);
  const offices = isAdmin ? OFFICES : OFFICES.filter((o) => o.value === user.office);
  const news = [...(posts.data ?? EMPTY)].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 4);
  const firstName = (user.name || user.email).split(/[\s@]/)[0];
  const reviewCount = isAdmin ? (docs.data ?? EMPTY).filter((d) => d.status === "Pending").length : 0;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description={`${longDay(new Date())}${reviewCount ? `. ${plural(reviewCount, "document")} to review.` : ""}`}
      >
        <Button asChild variant="outline">
          <Link to="/schedule?new=1">
            <CalendarPlus /> Add event
          </Link>
        </Button>
        {isAdmin ? (
          <Button asChild>
            <Link to="/documents?tab=requests&new=1">
              <Send /> Request document
            </Link>
          </Button>
        ) : (
          <Button asChild>
            <Link to="/documents?new=1">
              <Upload /> Upload document
            </Link>
          </Button>
        )}
      </PageHeader>

      <ErrorNote error={error} onRetry={() => [docs, requests, posts, events].forEach((r) => r.reload())} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel>
            <PanelTitle to="/documents" linkText="See all">
              Needs your attention
            </PanelTitle>
            {docs.loading || requests.loading ? (
              <SkeletonRows rows={3} />
            ) : (
              <Attention
                isAdmin={isAdmin}
                docs={docs.data ?? EMPTY}
                requests={requests.data ?? EMPTY}
                driveOff={driveOff}
              />
            )}
          </Panel>

          <Panel>
            <PanelTitle to="/documents?tab=requests" linkText="See all">
              {isAdmin ? "Requested documents by office" : "Your office’s requested documents"}
            </PanelTitle>
            {requests.loading ? (
              <SkeletonRows rows={isAdmin ? 8 : 1} />
            ) : (
              <OfficeProgress offices={offices} requests={requests.data ?? EMPTY} />
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel>
            <PanelTitle to="/schedule" linkText="See all">
              Coming up
            </PanelTitle>
            {events.loading ? <SkeletonRows rows={3} /> : <Agenda events={events.data ?? EMPTY} />}
          </Panel>

          <Panel>
            <PanelTitle to="/announcements" linkText="See all">
              Announcements
            </PanelTitle>
            {posts.loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : news.length ? (
              <ul className="divide-y">
                {news.map((a) => (
                  <li key={a.id}>
                    <Link to={`/announcements/${a.id}`} className="block px-5 py-3.5 transition-colors hover:bg-muted/60">
                      <span className="flex items-start gap-2 font-medium">
                        <span className="line-clamp-2 min-w-0 flex-1">{a.title}</span>
                        {a.pinned ? <Pin aria-label="Pinned" className="mt-1 size-3.5 shrink-0 text-rust dark:text-marigold" /> : null}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{plainText(a.body)}</span>
                      <span className="mt-1 block text-[13px] text-muted-foreground">
                        {officeShort(a.office) || a.postedBy}, {timeAgo(a.createdAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-muted-foreground">No announcements yet.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
