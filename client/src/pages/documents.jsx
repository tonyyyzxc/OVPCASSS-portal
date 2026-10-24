import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  MoreVertical,
  Upload,
  Cloud,
  CloudOff,
  Eye,
  Trash2,
  ExternalLink,
  ClipboardList,
  Send,
} from "lucide-react";
import FilterDropdown from "@/components/FilterDropdown";
import UploadDocumentModal from "@/components/uploadDocumentModal";
import RequestDocumentModal from "@/components/requestDocumentModal";
import { cn } from "@/lib/utils";
import { AnimatePresence, MotionConfig } from "motion/react";
import { Skeleton, StreakBar } from "../components/loading";

const API_URL = import.meta.env.VITE_API_URL;

const officeOptions = [
  { label: "All offices", value: "all" },
  { label: "Registrar's Office", value: "Registrar's Office" },
  { label: "Finance Office", value: "Finance Office" },
  { label: "Guidance Office", value: "Guidance Office" },
  { label: "Academic Affairs", value: "Academic Affairs" },
  { label: "Human Resources", value: "Human Resources" },
  { label: "Admissions Office", value: "Admissions Office" },
];

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Pending", value: "Pending" },
  { label: "Approved", value: "Approved" },
  { label: "Rejected", value: "Rejected" },
];

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

const requestStateStyles = {
  Waiting: "bg-black/5 text-black/60",
  Submitted: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

const getSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
};

// Small profile photo, or the first letter of the email if there is none.
function Avatar({ email, src }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="w-5 h-5 rounded-full bg-black/5 flex items-center justify-center text-[10px] font-semibold text-black/70 shrink-0 overflow-hidden">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        (email || "?")[0].toUpperCase()
      )}
    </div>
  );
}

function RowMenu({ onView, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close when clicking anywhere outside the menu
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="p-1 rounded hover:bg-black/5"
        aria-label="Document actions"
      >
        <MoreVertical className="w-4 h-4 text-black/40" strokeWidth={1.75} />
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-10 w-40 bg-white border border-black/10 rounded-lg shadow-lg py-1">
          <button
            onClick={() => {
              setOpen(false);
              onView();
            }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-black hover:bg-black/5"
          >
            <Eye className="w-4 h-4" strokeWidth={1.75} />
            View details
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function Documents() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("shared"); // "shared" | "requests" | "mine"
  const [officeFilter, setOfficeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  // The request an upload is answering (null for a normal upload)
  const [uploadRequest, setUploadRequest] = useState(null);
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  // Offices (with their accounts) the admin can send a request to
  const [requestOffices, setRequestOffices] = useState([]);

  const [docs, setDocs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSharedOwner, setIsSharedOwner] = useState(false);
  // True when the shared drive's owner hasn't connected Google yet
  const [sharedNeedsConnect, setSharedNeedsConnect] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  const authHeaders = useMemo(
    () => ({ Authorization: `Bearer ${token}` }),
    [token],
  );

  const me = getSavedUser();
  const isAdmin = me.role === "admin";
  // Staff only see their own office's requests, so they don't get an Office column
  const requestGrid = isAdmin
    ? "grid-cols-[2fr_1.2fr_1fr_0.8fr_240px]"
    : "grid-cols-[2fr_1fr_0.8fr_240px]";
  // Staff can answer a request for their own office while it is waiting or rejected
  const canUploadFor = (r) =>
    !!me.office &&
    r.office === me.office.trim() &&
    (r.state === "Waiting" || r.state === "Rejected");

  const selectTab = (tab) => {
    setActiveTab(tab);
    setError("");
    if (tab === "shared") {
      setSharedNeedsConnect(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/drive/status`, {
          headers: authHeaders,
        });
        const data = await res.json();
        if (!cancelled) setIsSharedOwner(!!data.isSharedOwner);
      } catch (err) {
        if (!cancelled) console.error("Drive status check failed:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authHeaders]);

  // Remove the "?drive=..." left in the URL after the Google redirect
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("drive"))
      window.history.replaceState({}, "", window.location.pathname);
  }, []);

  // Only the Shared tab loads documents; My Drive just opens Google Drive
  useEffect(() => {
    if (activeTab !== "shared") {
      return;
    }
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/drive/shared`, {
          headers: authHeaders,
          signal: controller.signal,
        });
        if (res.status === 503) {
          setSharedNeedsConnect(true);
          return;
        }
        if (!res.ok) throw new Error("Failed to load documents");
        setDocs(await res.json());
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError("Couldn't load documents. Try again.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();
    return () => controller.abort();
  }, [activeTab, authHeaders]);

  // The Requests tab loads its own list
  useEffect(() => {
    if (activeTab !== "requests") return;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/requests`, {
          headers: authHeaders,
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load requests");
        setRequests(await res.json());
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError("Couldn't load requests. Try again.");
      } finally {
        if (!controller.signal.aborted) setRequestsLoading(false);
      }
    })();
    return () => controller.abort();
  }, [activeTab, authHeaders]);

  const handleConnectDrive = async () => {
    try {
      const res = await fetch(`${API_URL}/api/drive/connect`, {
        headers: authHeaders,
      });
      const data = await res.json();
      window.location.href = data.url;
    } catch (err) {
      console.error("Failed to start Drive connection:", err);
    }
  };

  const handleUpload = async (newDoc) => {
    const formData = new FormData();
    formData.append("file", newDoc.file);
    formData.append("office", newDoc.office);
    if (uploadRequest) formData.append("requestId", uploadRequest.id);
    if (newDoc.notes) formData.append("notes", newDoc.notes);

    try {
      const res = await fetch(`${API_URL}/api/drive/upload`, {
        method: "POST",
        headers: authHeaders,
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const row = await res.json();
      setDocs((prev) => [row, ...prev]);
      if (uploadRequest) {
        try {
          const refreshed = await fetch(`${API_URL}/api/requests`, {
            headers: authHeaders,
          });
          if (!refreshed.ok) throw new Error("Failed to load requests");
          setRequests(await refreshed.json());
        } catch (err) {
          console.error(err);
          setError("Couldn't load requests. Try again.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Upload failed. Try again.");
    }
  };

  const fetchOffices = async () => {
    try {
      const res = await fetch(`${API_URL}/api/requests/offices`, {
        headers: authHeaders,
      });
      if (!res.ok) throw new Error("Failed to load offices");
      setRequestOffices(await res.json());
    } catch (err) {
      console.error(err);
      setError("Couldn't load offices. Try again.");
    }
  };

  const handleCreateRequest = async (data) => {
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not create request");
      setRequests((prev) => [...body, ...prev]);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not create request. Try again.");
    }
  };

  const handleDeleteRequest = async (r) => {
    if (
      !window.confirm(
        `Delete the request "${r.title}" for ${r.office}? Any document already uploaded stays in the Shared Drive.`,
      )
    )
      return;

    setError("");
    try {
      const res = await fetch(`${API_URL}/api/requests/${r.id}`, {
        method: "DELETE",
        headers: authHeaders,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      setRequests((prev) => prev.filter((x) => x.id !== r.id));
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not delete request. Try again.");
    }
  };

  const handleDelete = async (doc) => {
    if (
      !window.confirm(
        `Delete "${doc.name}"? This also removes the file from Google Drive.`,
      )
    )
      return;

    try {
      const res = await fetch(`${API_URL}/api/drive/${doc.id}`, {
        method: "DELETE",
        headers: authHeaders,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err) {
      console.error(err);
      setError(err.message || "Delete failed. Try again.");
    }
  };

  // Open Google Drive in a popup window over the portal.
  // "authuser" hints which Google account to use if several are signed in.
  const handleOpenDrive = () => {
    const w = 1100;
    const h = 760;
    const left = Math.max(0, window.screenX + (window.outerWidth - w) / 2);
    const top = Math.max(0, window.screenY + (window.outerHeight - h) / 2);

    let email = "";
    try {
      email = JSON.parse(localStorage.getItem("user"))?.email || "";
    } catch {
      // ignore bad saved user
    }
    const url = new URL("https://drive.google.com/drive/my-drive");
    if (email) url.searchParams.set("authuser", email);

    const popup = window.open(
      url.toString(),
      "gdrive-popup",
      `popup=yes,width=${w},height=${h},left=${left},top=${top}`,
    );
    if (!popup) {
      setError(
        "Your browser blocked the pop-up. Allow pop-ups for this site and try again.",
      );
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = docs.filter((doc) => {
    if (query && !doc.name?.toLowerCase().includes(query)) return false;
    if (officeFilter !== "all" && doc.office !== officeFilter) return false;
    if (statusFilter !== "all" && doc.status !== statusFilter) return false;
    return true;
  });

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-4">
      {isLoading && <p role="status" className="sr-only">Loading...</p>}
      {/* Tabs */}
      <div className="flex items-center gap-1 bg-black/5 rounded-lg p-1 w-fit">
        <button
          onClick={() => selectTab("shared")}
          className={cn(
            "flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium transition-colors",
            activeTab === "shared"
              ? "bg-white text-black shadow-sm"
              : "text-black/60 hover:text-black",
          )}
        >
          <Cloud className="w-4 h-4" strokeWidth={1.75} />
          Shared Drive
        </button>
        <button
          onClick={() => selectTab("requests")}
          className={cn(
            "flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium transition-colors",
            activeTab === "requests"
              ? "bg-white text-black shadow-sm"
              : "text-black/60 hover:text-black",
          )}
        >
          <ClipboardList className="w-4 h-4" strokeWidth={1.75} />
          Requests
        </button>
        <button
          onClick={() => selectTab("mine")}
          className={cn(
            "flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium transition-colors",
            activeTab === "mine"
              ? "bg-white text-black shadow-sm"
              : "text-black/60 hover:text-black",
          )}
        >
          <Cloud className="w-4 h-4" strokeWidth={1.75} />
          My Drive
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      {activeTab === "requests" ? (
        <>
          {isAdmin && (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  fetchOffices();
                  setIsRequestOpen(true);
                }}
                className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800"
              >
                <Send className="w-4 h-4" strokeWidth={1.75} />
                Request document
              </button>
            </div>
          )}

          <div className="bg-white border border-black/10 rounded-xl">
            <div
              className={cn(
                "grid gap-4 px-5 py-3 border-b border-black/10",
                requestGrid,
              )}
            >
              <span className="text-xs font-medium text-black/40 tracking-wide">
                REQUEST
              </span>
              {isAdmin && (
                <span className="text-xs font-medium text-black/40 tracking-wide">
                  OFFICE
                </span>
              )}
              <span className="text-xs font-medium text-black/40 tracking-wide">
                REQUESTED
              </span>
              <span className="text-xs font-medium text-black/40 tracking-wide ml-8">
                STATUS
              </span>
              <span />
            </div>

            <div className="flex flex-col divide-y divide-black/5">
              {requestsLoading ? (
                Array.from({ length: 5 }, (_, index) => <div key={index} className={cn("grid gap-4 items-center px-5 py-3.5", requestGrid)}><Skeleton className="h-5 w-3/4" />{isAdmin && <Skeleton className="h-5 w-2/3" />}<Skeleton className="h-5 w-2/3" /><Skeleton className="h-6 w-16" /><Skeleton className="h-8 w-20 justify-self-end" /></div>)
              ) : requests.length === 0 ? (
                <div className="py-10 text-center text-sm text-black/40">
                  No requests yet.
                </div>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.id}
                    className={cn(
                      "grid gap-4 items-center px-5 py-3.5",
                      requestGrid,
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-black font-medium truncate">
                        {r.title}
                      </p>
                      {r.note && (
                        <p className="text-xs text-black/40 truncate">
                          {r.note}
                        </p>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-sm text-black",
                            r.officeEmail && "pl-6.5",
                          )}
                        >
                          {r.office}
                        </p>
                        {r.officeEmail && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Avatar
                              email={r.officeEmail}
                              src={r.officePicture}
                            />
                            <p className="text-xs text-black/40 truncate">
                              {r.officeEmail}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-black/60 pl-6.5">
                        {r.date}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Avatar
                          email={r.requestedByEmail || r.requestedBy}
                          src={r.requestedByPicture}
                        />
                        <p className="text-xs text-black/40 truncate">
                          {r.requestedByEmail || r.requestedBy}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "text-xs font-medium px-2 py-1 rounded-full w-fit ml-4",
                        requestStateStyles[r.state],
                      )}
                    >
                      {r.state}
                    </span>
                    <div className="flex justify-end gap-2">
                      {r.documentId && (
                        <button
                          onClick={() => navigate(`/documents/${r.documentId}`)}
                          className="border border-black/10 text-black text-xs font-medium px-3 h-8 rounded-lg hover:bg-black/5"
                        >
                          View
                        </button>
                      )}
                      {canUploadFor(r) && (
                        <button
                          onClick={() => {
                            setUploadRequest(r);
                            setIsUploadOpen(true);
                          }}
                          className="bg-black text-white text-xs font-medium px-3 h-8 rounded-lg hover:bg-neutral-800"
                        >
                          {r.state === "Rejected" ? "Upload again" : "Upload"}
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteRequest(r)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                          aria-label="Delete request"
                          title="Delete request"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : activeTab === "mine" ? (
        <div className="bg-white border border-black/10 rounded-xl flex flex-col items-center justify-center py-24">
          <Cloud className="w-8 h-8 text-black/30 mb-3" strokeWidth={1.5} />
          <p className="text-sm text-black/50 mb-4">
            Your personal Google Drive
          </p>
          <button
            onClick={handleOpenDrive}
            className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800"
          >
            <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
            Open Google Drive
          </button>
        </div>
      ) : sharedNeedsConnect ? (
        <div className="bg-white border border-black/10 rounded-xl flex flex-col items-center justify-center py-16">
          <CloudOff className="w-8 h-8 text-black/30 mb-3" strokeWidth={1.5} />
          <p className="text-sm font-medium text-black mb-1">
            The shared drive isn't connected
          </p>
          {isSharedOwner ? (
            <>
              <p className="text-sm text-black/50 mb-4">
                Connect your Google account once so everyone can use the shared
                drive.
              </p>
              <button
                onClick={handleConnectDrive}
                className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800"
              >
                Connect Google Drive
              </button>
            </>
          ) : (
            <p className="text-sm text-black/50">
              Ask the shared drive owner to connect it.
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Search + filters + upload */}
          <div className="flex items-center gap-3">
            <div className="flex-1 flex items-center gap-2 bg-white border border-black/10 rounded-lg px-3 h-10">
              <Search className="w-4 h-4 text-black/40" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="Search documents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 text-sm outline-none placeholder:text-black/40"
              />
            </div>

            <FilterDropdown
              label="All offices"
              options={officeOptions}
              value={officeFilter}
              onSelect={setOfficeFilter}
            />

            <FilterDropdown
              label="All statuses"
              options={statusOptions}
              value={statusFilter}
              onSelect={setStatusFilter}
            />

            <button
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800"
            >
              <Upload className="w-4 h-4" strokeWidth={1.75} />
              Upload document
            </button>
          </div>

          {/* Table */}
          <div className="bg-white border border-black/10 rounded-xl">
            <div className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_40px] gap-4 px-5 py-3 border-b border-black/10">
              <span className="text-xs font-medium text-black/40 tracking-wide">
                NAME
              </span>
              <span className="text-xs font-medium text-black/40 tracking-wide">
                OFFICE / UPLOADER
              </span>
              <span className="text-xs font-medium text-black/40 tracking-wide">
                MODIFIED
              </span>
              <span className="text-xs font-medium text-black/40 tracking-wide">
                STATUS
              </span>
              <span />
            </div>

            <div className="flex flex-col divide-y divide-black/5">
              {isLoading ? (
                Array.from({ length: 5 }, (_, index) => <div key={index} className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_40px] gap-4 items-center px-5 py-3.5"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-6 w-16" /><Skeleton className="h-5 w-5" /></div>)
              ) : filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-black/40">
                  No documents yet.
                </div>
              ) : (
                filtered.map((doc) => (
                  <div
                    key={doc.id}
                    className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_40px] gap-4 items-center px-5 py-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-green-600 text-sm">▲</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/documents/${doc.id}`)}
                        className="text-sm text-blue-700 font-medium hover:underline cursor-pointer text-left truncate"
                      >
                        {doc.name}
                      </button>
                    </div>
                    <div>
                      <p className="text-sm text-black dark:text-white pl-6.5">
                        {doc.office}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Avatar
                          email={doc.uploader}
                          src={doc.uploaderPicture}
                        />
                        <p className="text-xs text-black/40 truncate">
                          {doc.uploader}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm text-black/60">{doc.date}</span>
                    <span
                      className={cn(
                        "text-xs font-medium px-2 py-1 rounded-full w-fit",
                        statusStyles[doc.status],
                      )}
                    >
                      {doc.status}
                    </span>
                    <RowMenu
                      onView={() => navigate(`/documents/${doc.id}`)}
                      onDelete={() => handleDelete(doc)}
                    />
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center gap-2 px-5 py-3 border-t border-black/10">
              <span className="text-green-600 text-sm">▲</span>
              <span className="text-xs text-black/50">
                Files are stored in your school's shared Google Drive folder
              </span>
            </div>
          </div>
        </>
      )}

      <UploadDocumentModal
        isOpen={isUploadOpen}
        onClose={() => {
          setIsUploadOpen(false);
          setUploadRequest(null);
        }}
        onUpload={handleUpload}
        requestTitle={uploadRequest?.title}
        requestNote={uploadRequest?.note}
      />

      <RequestDocumentModal
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
        onSubmit={handleCreateRequest}
        offices={requestOffices}
      />
      <AnimatePresence>{isLoading && <StreakBar />}</AnimatePresence>
    </div>
    </MotionConfig>
  );
}
