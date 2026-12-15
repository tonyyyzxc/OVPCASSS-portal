import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { Ellipsis, Paperclip, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, ErrorNote, PageHeader, Panel, SearchField, SkeletonRows } from "@/components/common";
import OfficeSelect from "@/components/officeSelect";
import { api, useResource } from "@/lib/api";
import { useFeedback } from "@/lib/feedbackContext";
import { plainText, plural, timeAgo } from "@/lib/format";
import { officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const AnnouncementComposer = lazy(() => import("@/components/announcementComposer"));
const EMPTY = [];

function Post({ a, onEdit, onPin, onDelete }) {
  return (
    <article className={cn("relative flex gap-4 px-5 py-5 transition-colors hover:bg-muted/50", a.pinned && "bg-accent/45")}>
      <div className="min-w-0 flex-1">
        {a.pinned ? (
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-pending">
            <Pin aria-hidden="true" className="size-3.5" /> Pinned by {a.pinnedBy}
          </p>
        ) : null}
        <h2 className="font-display text-xl leading-snug font-semibold wrap-break-word">
          <Link to={`/announcements/${a.id}`} className="after:absolute after:inset-0 hover:underline">
            {a.title}
          </Link>
        </h2>
        <p className="mt-1 line-clamp-2 max-w-[75ch] text-muted-foreground">{plainText(a.body)}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
          <span>
            {a.postedBy}
            {a.office ? ` from ${officeShort(a.office)}` : ""}, {timeAgo(a.createdAt)}
            {a.edited ? " (edited)" : ""}
          </span>
          {a.fileCount ? (
            <span className="flex items-center gap-1">
              <Paperclip aria-hidden="true" className="size-3.5" /> {plural(a.fileCount, "file")}
            </span>
          ) : null}
        </p>
      </div>
      {a.canPin || a.canDelete || a.canEdit ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative z-10 -mr-2 -mt-1" aria-label={`Actions for ${a.title}`}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {a.canPin ? (
              <DropdownMenuItem className="gap-2 py-2" onSelect={() => onPin(a)}>
                {a.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                {a.pinned ? "Unpin" : "Pin to top"}
              </DropdownMenuItem>
            ) : null}
            {a.canEdit ? (
              <DropdownMenuItem className="gap-2 py-2" onSelect={() => onEdit(a)}>
                <Pencil className="size-4" /> Edit
              </DropdownMenuItem>
            ) : null}
            {a.canDelete ? (
              <DropdownMenuItem className="gap-2 py-2 text-rejected" onSelect={() => onDelete(a)}>
                <Trash2 className="size-4" /> Delete
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </article>
  );
}

export default function Announcements() {
  const { toast, confirm } = useFeedback();
  const { data, loading, error, setData, reload } = useResource("/api/announcements");
  const [search, setSearch] = useState("");
  const [office, setOffice] = useState("all");
  const [composer, setComposer] = useState({ open: false, announcement: null });

  const query = search.trim().toLowerCase();
  const shown = (data ?? EMPTY)
    .filter(
      (a) =>
        (office === "all" || a.office === office) &&
        (!query || [a.title, a.body, a.postedBy, a.office].some((f) => f?.toLowerCase().includes(query))),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const write = () => setComposer({ open: true, announcement: null });

  const togglePin = async (a) => {
    try {
      const result = await api(`/api/announcements/${a.id}/pin`, { method: "PATCH", body: { pinned: !a.pinned } });
      setData((list) => list.map((x) => (x.id === a.id ? { ...x, ...result } : x)));
      toast(result.pinned ? "Pinned to the top" : "Unpinned");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async (a) => {
    const ok = await confirm({
      title: "Delete this announcement?",
      description: `“${a.title}”${a.fileCount ? ` and its ${plural(a.fileCount, "file")}` : ""} will be removed for everyone. This can’t be undone.`,
      action: "Delete announcement",
    });
    if (!ok) return;
    try {
      await api(`/api/announcements/${a.id}`, { method: "DELETE" });
      setData((list) => list.filter((x) => x.id !== a.id));
      toast("Announcement deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <>
      <PageHeader title="Announcements" description="News and notices from across the offices.">
        <Button onClick={write}>
          <Plus /> New announcement
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <SearchField label="Search announcements" value={search} onChange={setSearch} />
        <OfficeSelect aria-label="Filter by office" allLabel="All offices" value={office} onChange={setOffice} className="w-40" />
      </div>

      <ErrorNote error={error} onRetry={reload} />

      <Panel className="overflow-hidden">
        {loading ? (
          <SkeletonRows rows={4} />
        ) : shown.length ? (
          <div className="divide-y">
            {shown.map((a) => (
              <Post
                key={a.id}
                a={a}
                onPin={togglePin}
                onEdit={(announcement) => setComposer({ open: true, announcement })}
                onDelete={remove}
              />
            ))}
          </div>
        ) : query || office !== "all" ? (
          <EmptyState title="No announcements match">Try another office or a shorter search.</EmptyState>
        ) : (
          <EmptyState title="No announcements yet" action={<Button onClick={write}>Write the first one</Button>}>
            Post news, reminders or files for every office to see.
          </EmptyState>
        )}
      </Panel>

      <Suspense>
        {composer.open ? (
          <AnnouncementComposer
            open
            announcement={composer.announcement}
            onClose={() => setComposer({ open: false, announcement: null })}
            onSaved={(saved) => {
              setData((list) =>
                composer.announcement ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...(list ?? EMPTY)],
              );
              toast(composer.announcement ? "Changes saved" : "Announcement posted");
            }}
          />
        ) : null}
      </Suspense>
    </>
  );
}
