import { useState } from "react";
import {
  CircleAlert,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 flex-1 basis-72">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-[65ch] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

export function Panel({ className, ...props }) {
  return <section className={cn("rounded-lg border bg-card", className)} {...props} />;
}

const initialsOf = (name = "") =>
  name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((n) => n[0]).join("").toUpperCase() || "?";

// Profile photo, or initials when there is none (or it fails to load).
export function Avatar({ name, src, className }) {
  const [failedSrc, setFailedSrc] = useState("");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-marigold text-xs font-semibold text-navy select-none",
        className,
      )}
    >
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          width="32"
          height="32"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}

const statusStyle = {
  Pending: "text-pending bg-pending/12",
  Waiting: "text-pending bg-pending/12",
  Submitted: "text-info bg-info/12",
  Approved: "text-approved bg-approved/12",
  Rejected: "text-rejected bg-rejected/12",
};
// The same words everywhere; "Pending" and "Waiting" mean different things to people.
const statusText = {
  Pending: "Needs review",
  Waiting: "Waiting for file",
  Submitted: "In review",
  Approved: "Approved",
  Rejected: "Rejected",
};

export function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded px-2 py-0.5 text-[13px] font-medium whitespace-nowrap",
        statusStyle[status] ?? "bg-muted text-muted-foreground",
        className,
      )}
    >
      {statusText[status] ?? status}
    </span>
  );
}

const fileKinds = [
  [/\.(xlsx?|csv|ods)$/i, FileSpreadsheet, "text-approved"],
  [/\.(pptx?|odp)$/i, Presentation, "text-rust"],
  [/\.(png|jpe?g|gif|webp|svg)$/i, FileImage, "text-info"],
  [/\.(pdf)$/i, FileText, "text-rejected"],
  [/\.(docx?|odt|rtf|txt)$/i, FileText, "text-info"],
];
export function FileIcon({ name = "", className }) {
  const [, Icon, color] = fileKinds.find(([re]) => re.test(name)) ?? [0, File, "text-muted-foreground"];
  return <Icon aria-hidden="true" strokeWidth={1.6} className={cn("size-5 shrink-0", color, className)} />;
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div aria-hidden="true" className="weave mb-5 h-10 w-30 [--weave-size:20px]" />
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {children ? <p className="mt-1.5 max-w-[46ch] text-muted-foreground">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorNote({ error, onRetry }) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg bg-rejected/10 px-4 py-3 text-sm text-rejected"
    >
      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{error.message ?? error}</span>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded bg-muted", className)} />;
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div role="status" className="divide-y">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="size-8" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange, label, className }) {
  return (
    <div className={cn("relative min-w-48 flex-1", className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="text"
        role="searchbox"
        name="search"
        autoComplete="off"
        aria-label={label}
        placeholder={`${label}…`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-card pr-9 pl-9 text-sm placeholder:text-muted-foreground"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

// Row of mutually exclusive choices: page tabs, filters and view switches.
export function Segments({ options, value, onChange, label, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex max-w-full gap-1 overflow-x-auto rounded-md bg-muted p-1 [scrollbar-width:none]", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-offset-0",
            o.value === value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {o.count ? (
            <span className="text-xs text-muted-foreground tabular-nums">{o.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

// Label, control and error for one form field.
export function Field({ label, htmlFor, hint, error, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-sm text-rejected">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
