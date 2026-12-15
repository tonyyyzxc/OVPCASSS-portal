import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Ellipsis, ExternalLink, Eye, Send, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  EmptyState,
  ErrorNote,
  FileIcon,
  PageHeader,
  Panel,
  SearchField,
  Segments,
  SkeletonRows,
  StatusBadge,
} from "@/components/common";
import OfficeSelect from "@/components/officeSelect";
import RequestDocumentModal from "@/components/requestDocumentModal";
import UploadDocumentModal from "@/components/uploadDocumentModal";
import { api, useResource } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { useFeedback } from "@/lib/feedbackContext";
import { dueLabel, isOpenRequest, isOverdue, plural, shortDate, timeAgo } from "@/lib/format";
import { officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const EMPTY = [];
const docStatuses = [
  { value: "all", label: "All" },
  { value: "Pending", label: "Needs review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];
const requestStates = [
  { value: "all", label: "All" },
  { value: "Waiting", label: "Waiting for file" },
  { value: "Submitted", label: "In review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
];

const withCounts = (options, rows, key) =>
  options.map((o) => ({
    ...o,
    count: o.value === "all" ? rows.length : rows.filter((r) => r[key] === o.value).length,
  }));

const headClass = "px-5 py-3 text-left text-[13px] font-medium text-muted-foreground";
const cellClass = "px-5 py-3.5 align-middle";

function DocumentTable({ docs, onDelete }) {
  return (
    <table className="block w-full text-sm md:table">
      <thead className="hidden border-b md:table-header-group">
        <tr>
          <th className={headClass}>Document</th>
          <th className={headClass}>Office</th>
          <th className={headClass}>Updated</th>
          <th className={headClass}>Status</th>
          <th className="w-14">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="block divide-y md:table-row-group">
        {docs.map((doc) => (
          <tr
            key={doc.id}
            className="relative grid grid-cols-[1fr_auto] gap-y-2 py-3 transition-colors hover:bg-muted/50 md:table-row md:py-0"
          >
            <td className={cn(cellClass, "col-span-2 max-w-0 min-w-full py-0 md:w-[42%] md:min-w-0 md:py-3.5")}>
              <div className="flex items-center gap-3 pr-10 md:pr-0">
                <FileIcon name={doc.name} />
                <div className="min-w-0">
                  <Link to={`/documents/${doc.id}`} className="block truncate text-[15px] font-medium hover:underline">
                    {doc.name}
                  </Link>
                  <span className="block truncate text-[13px] text-muted-foreground">{doc.uploader}</span>
                </div>
              </div>
            </td>
            <td className={cn(cellClass, "hidden md:table-cell")}>{officeShort(doc.office)}</td>
            <td className={cn(cellClass, "py-0 pl-13 text-muted-foreground md:py-3.5 md:pl-5 md:whitespace-nowrap")}>
              <span className="md:hidden">{officeShort(doc.office)}, </span>
              <time dateTime={doc.modifiedAt} title={new Date(doc.modifiedAt).toLocaleString()}>
                {timeAgo(doc.modifiedAt)}
              </time>
            </td>
            <td className={cn(cellClass, "py-0 md:py-3.5")}>
              <StatusBadge status={doc.status} />
            </td>
            <td className="absolute top-2 right-2 md:static md:pr-3 md:text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={`Actions for ${doc.name}`}>
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem asChild className="gap-2 py-2">
                    <Link to={`/documents/${doc.id}`}>
                      <Eye className="size-4" /> View details
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="gap-2 py-2">
                    <a href={doc.link} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-4" /> Open in Drive
                    </a>
                  </DropdownMenuItem>
                  {doc.canDelete ? (
                    <DropdownMenuItem className="gap-2 py-2 text-rejected" onSelect={() => onDelete(doc)}>
                      <Trash2 className="size-4" /> Delete
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RequestList({ requests, isAdmin, canUploadFor, onUpload, onDelete }) {
  return (
    <ul className="divide-y">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
          <div className="min-w-0 flex-1 basis-72">
            <p className="text-[15px] font-medium wrap-break-word">{r.title}</p>
            {r.note ? <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{r.note}</p> : null}
            <p className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground">
              <Avatar name={r.requestedBy} src={r.requestedByPicture} className="size-5 text-[10px]" />
              <span className="min-w-0 truncate">
                {r.requestedBy} asked {isAdmin ? officeShort(r.office) : "your office"} on {shortDate(r.createdAt)}
              </span>
            </p>
          </div>
          {r.dueDate && r.state !== "Approved" ? (
            <span className={cn("text-sm", isOverdue(r) ? "font-semibold text-rejected" : "text-muted-foreground")}>
              {dueLabel(r.dueDate)}
            </span>
          ) : null}
          <StatusBadge status={r.state} />
          <div className="flex items-center gap-2">
            {r.documentId ? (
              <Button asChild variant="outline" size="sm">
                <Link to={`/documents/${r.documentId}`}>View file</Link>
              </Button>
            ) : null}
            {canUploadFor(r) ? (
              <Button size="sm" onClick={() => onUpload(r)}>
                <Upload /> {r.state === "Rejected" ? "Upload again" : "Upload"}
              </Button>
            ) : null}
            {isAdmin ? (
              <Button variant="ghost" size="icon" aria-label={`Delete request ${r.title}`} onClick={() => onDelete(r)}>
                <Trash2 />
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ConnectDrive({ onError }) {
  const status = useResource("/api/drive/status");
  const connect = async () => {
    try {
      window.location.href = (await api("/api/drive/connect")).url;
    } catch (err) {
      onError(err.message);
    }
  };
  return (
    <EmptyState
      title="The shared drive isn’t connected"
      action={status.data?.isSharedOwner ? <Button onClick={connect}>Connect Google Drive</Button> : null}
    >
      {status.data?.isSharedOwner
        ? "Connect your Google account once, and every office can send and open files here."
        : "Documents will appear once the drive’s owner signs in and connects Google Drive."}
    </EmptyState>
  );
}

export default function Documents() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user.role === "admin";
  const docs = useResource("/api/drive/shared");
  const requests = useResource("/api/requests");

  // Filters live in the URL, so they survive going back and can be shared.
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "requests" ? "requests" : "documents";
  const office = params.get("office") ?? "all";
  const status = params.get("status") ?? "all";
  const search = params.get("q") ?? "";
  const set = (changes) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("drive");
        for (const [key, value] of Object.entries(changes))
          if (!value || value === "all") next.delete(key);
          else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const [uploadFor, setUploadFor] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(() => params.has("new") && tab === "documents");
  const [requestOpen, setRequestOpen] = useState(() => params.has("new") && tab === "requests" && isAdmin);

  const onDocuments = tab === "documents";
  const source = onDocuments ? docs : requests;
  const statusKey = onDocuments ? "status" : "state";
  const query = search.trim().toLowerCase();
  const inScope = (source.data ?? EMPTY).filter(
    (row) =>
      (office === "all" || row.office === office) &&
      (!query || [row.name, row.title, row.note, row.uploader].some((f) => f?.toLowerCase().includes(query))),
  );
  const rows = status === "all" ? inScope : inScope.filter((row) => row[statusKey] === status);
  const filtered = office !== "all" || status !== "all" || !!query;
  const driveOff = onDocuments && docs.error?.status === 503;
  const openRequests = (requests.data ?? EMPTY).filter(isOpenRequest).length;

  const canUploadFor = (r) => !!user.office && r.office === user.office.trim() && isOpenRequest(r);

  const deleteDoc = async (doc) => {
    const ok = await confirm({
      title: "Delete this document?",
      description: `“${doc.name}” and its comments will be removed here and from Google Drive. This can’t be undone.`,
      action: "Delete document",
    });
    if (!ok) return;
    try {
      await api(`/api/drive/${doc.id}`, { method: "DELETE" });
      docs.setData((list) => list.filter((d) => d.id !== doc.id));
      requests.reload();
      toast("Document deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const deleteRequest = async (r) => {
    const ok = await confirm({
      title: "Delete this request?",
      description: `${officeShort(r.office)} will no longer see “${r.title}”. A file already sent for it stays in Documents.`,
      action: "Delete request",
    });
    if (!ok) return;
    try {
      await api(`/api/requests/${r.id}`, { method: "DELETE" });
      requests.setData((list) => list.filter((x) => x.id !== r.id));
      toast("Request deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Documents"
        description={
          onDocuments
            ? "Files every office has sent for review, kept in the shared Google Drive."
            : isAdmin
              ? "Files you’ve asked offices to send."
              : "Files your office has been asked to send."
        }
      >
        <Button asChild variant="ghost">
          <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer">
            <ExternalLink /> My Google Drive
          </a>
        </Button>
        {isAdmin ? (
          <Button variant={onDocuments ? "outline" : "default"} onClick={() => setRequestOpen(true)}>
            <Send /> Request document
          </Button>
        ) : null}
        {onDocuments || !isAdmin ? (
          <Button onClick={() => setUploadOpen(true)} disabled={driveOff}>
            <Upload /> Upload document
          </Button>
        ) : null}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Segments
          label="Section"
          value={tab}
          onChange={(value) => set({ tab: value === "requests" ? value : "", status: "", new: "" })}
          options={[
            { value: "documents", label: "Files" },
            { value: "requests", label: "Requests", count: openRequests },
          ]}
        />
        <SearchField
          label={onDocuments ? "Search files" : "Search requests"}
          value={search}
          onChange={(q) => set({ q })}
        />
        {isAdmin || onDocuments ? (
          <OfficeSelect
            aria-label="Filter by office"
            allLabel="All offices"
            value={office}
            onChange={(value) => set({ office: value })}
            className="w-40"
          />
        ) : null}
      </div>

      {driveOff ? null : <ErrorNote error={source.error} onRetry={source.reload} />}

      <Panel>
        {driveOff ? (
          <ConnectDrive onError={(message) => toast(message, "error")} />
        ) : (
          <>
            <div className="border-b px-5 py-3">
              <Segments
                label="Filter by status"
                className="w-fit bg-transparent p-0 [&_[aria-pressed=true]]:bg-accent [&_[aria-pressed=true]]:shadow-none"
                value={status}
                onChange={(value) => set({ status: value })}
                options={withCounts(onDocuments ? docStatuses : requestStates, inScope, statusKey)}
              />
            </div>
            {source.loading ? (
              <SkeletonRows rows={6} />
            ) : rows.length === 0 ? (
              filtered ? (
                <EmptyState
                  title={onDocuments ? "No files match" : "No requests match"}
                  action={
                    <Button variant="outline" onClick={() => set({ q: "", office: "", status: "" })}>
                      Clear filters
                    </Button>
                  }
                >
                  Try another office or status, or a shorter search.
                </EmptyState>
              ) : onDocuments ? (
                <EmptyState
                  title="No files yet"
                  action={<Button onClick={() => setUploadOpen(true)}>Upload the first document</Button>}
                >
                  Files appear here as soon as an office sends them.
                </EmptyState>
              ) : (
                <EmptyState
                  title="No requests yet"
                  action={isAdmin ? <Button onClick={() => setRequestOpen(true)}>Request a document</Button> : null}
                >
                  {isAdmin
                    ? "Ask one or more offices for a file and follow it from here."
                    : "When an admin asks your office for a file, you’ll answer it here."}
                </EmptyState>
              )
            ) : onDocuments ? (
              <DocumentTable docs={rows} onDelete={deleteDoc} />
            ) : (
              <RequestList
                requests={rows}
                isAdmin={isAdmin}
                canUploadFor={canUploadFor}
                onUpload={(r) => {
                  setUploadFor(r);
                  setUploadOpen(true);
                }}
                onDelete={deleteRequest}
              />
            )}
          </>
        )}
      </Panel>

      <UploadDocumentModal
        open={uploadOpen}
        request={uploadFor}
        onClose={() => {
          setUploadOpen(false);
          setUploadFor(null);
          if (params.has("new")) set({ new: "" });
        }}
        onUploaded={(row) => {
          docs.setData((list) => [row, ...(list ?? EMPTY)]);
          requests.reload();
          toast("Document uploaded and sent for review");
        }}
      />
      <RequestDocumentModal
        open={requestOpen}
        onClose={() => {
          setRequestOpen(false);
          if (params.has("new")) set({ new: "" });
        }}
        onCreated={(created) => {
          requests.setData((list) => [...created, ...(list ?? EMPTY)]);
          set({ tab: "requests", status: "", q: "", office: "", new: "" });
          toast(`Request sent to ${plural(created.length, "office")}`);
        }}
      />
    </>
  );
}
