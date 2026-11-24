import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, FileText, X } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  FadeIn,
  fadeTransition,
  riseIn,
  Skeleton,
  staggerContainer,
  StreakBar,
} from "../components/loading";
import { useAuth } from "../lib/authContext";

const API_URL = import.meta.env.VITE_API_URL;
const officeLabel = (office) =>
  office === "OVPCASSS"
    ? "OVPCASSS - Office of the Vice President for Culture, Arts, Sports, and Student Services"
    : office;

// This is the office directory; all counts and activity below come from saved data.
const offices = [
  {
    name: "Office of the Vice President for Culture, Arts, Sports, and Student Services",
    icon: "OVPCASSS",
    value: "OVPCASSS",
  },
  {
    name: "Culture and the Arts, Sports Development Unit (CASDevU)",
    icon: "CASDevU",
  },
  { name: "Institutional Student Programs and Services (ISPS)", icon: "ISPS" },
  {
    name: "Student Leadership and Development Unit (SLeDevU)",
    icon: "SLeDevU",
  },
  { name: "Student Welfare and Engagement Unit (SWEU)", icon: "SWEU" },
  { name: "Medical Unit", icon: "MU" },
  { name: "Dental Unit", icon: "DU" },
  { name: "Dormitory", icon: "DORM" },
];

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Waiting: "bg-yellow-50 text-yellow-700",
  Submitted: "bg-blue-50 text-blue-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

export default function Dashboard() {
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [docs, setDocs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [scheduleEvents, setScheduleEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const { user: authUser } = useAuth();
  const user = authUser || {};
  const isAdmin = user.role === "admin";

  useEffect(() => {
    const controller = new AbortController();
    const loadEndpoint = async (path) => {
      try {
        const response = await fetch(`${API_URL}${path}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(path);
        return await response.json();
      } catch (error) {
        if (error.name !== "AbortError") setLoadError(true);
        return [];
      }
    };

    (async () => {
      const paths = [
        "/api/drive/shared",
        "/api/requests",
        "/api/announcements",
        "/api/schedule",
      ];
      if (isAdmin) paths.push("/api/users");
      const [documents, documentRequests, posts, schedule, accounts] = await Promise.all(
        paths.map(loadEndpoint),
      );
      if (controller.signal.aborted) return;
      setDocs(documents);
      setRequests(documentRequests);
      setAnnouncements(posts);
      setScheduleEvents(schedule);
      if (isAdmin) setUsers(accounts);
      setLoading(false);
    })();

    return () => controller.abort();
  }, [isAdmin, user.office]);

  const visibleOffices = isAdmin
    ? offices
    : offices.filter((office) => (office.value || office.name) === user.office);
  const recentDocuments = [...docs]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
  const recentAnnouncements = announcements.slice(0, 3);
  const upcomingSchedule = scheduleEvents
    .filter((event) => new Date(event.startTime) >= new Date())
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    .slice(0, 3);
  const staffCount = (office) =>
    isAdmin
      ? users.filter(
          (account) => account.office === office && account.role !== "admin",
        ).length
      : office === user.office
        ? 1
        : 0;
  const pendingCount = (office) =>
    requests.filter(
      (request) => request.office === office && request.state === "Waiting",
    ).length;
  const officeDocuments = selectedOffice
    ? docs.filter((doc) => doc.office === (selectedOffice.value || selectedOffice.name)).slice(0, 5)
    : [];

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex flex-col gap-6">
      {loading && <p role="status" className="sr-only">Loading...</p>}
      <section aria-labelledby="offices-heading">
        {loading ? (
          <header className="mb-3">
            <h2 id="offices-heading" className="font-semibold text-black">Office overview</h2>
            <p className="text-sm text-black/50">Select an office to view its document activity.</p>
          </header>
        ) : (
          <motion.header
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={fadeTransition}
            className="mb-3"
          >
            <h2 id="offices-heading" className="font-semibold text-black">Office overview</h2>
            <p className="text-sm text-black/50">Select an office to view its document activity.</p>
          </motion.header>
        )}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
            {visibleOffices.map((office) => (
              <div key={office.value || office.name} className="rounded-xl border border-black/10 bg-white p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <Skeleton className="h-9 w-16" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <Skeleton className="mb-3 h-10 w-4/5" />
                <div className="flex gap-6">
                  <div><Skeleton className="mb-1 h-7 w-8" /><Skeleton className="h-3 w-20" /></div>
                  <div><Skeleton className="mb-1 h-7 w-8" /><Skeleton className="h-3 w-20" /></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {visibleOffices.map((office) => (
            <motion.button
              variants={riseIn}
              key={office.value || office.name}
              type="button"
              onClick={() => setSelectedOffice(office)}
              aria-label={`View ${office.name} overview`}
              className="group rounded-xl border border-black/10 bg-white p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-black/25 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-black/30"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <span
                  className="flex h-9 w-fit min-w-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-black/5 px-2 text-xs font-semibold text-black/70"
                  aria-hidden="true"
                >
                  {office.icon}
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-yellow-50 px-2.5 py-1 text-xs font-semibold text-yellow-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" aria-hidden="true" />
                  {pendingCount(office.value || office.name)} pending
                </span>
              </div>
              <p className="mb-3 line-clamp-2 min-h-10 text-sm font-medium text-black">
                {office.name}
              </p>
              <div className="flex items-end justify-between border-t border-black/5 pt-3">
                <div>
                  <p className="text-lg font-semibold text-black">
                    {staffCount(office.value || office.name)}
                  </p>
                  <p className="text-xs text-black/50">Staff assigned</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold leading-none text-yellow-600">
                    {pendingCount(office.value || office.name)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-yellow-700">Docs pending</p>
                </div>
              </div>
            </motion.button>
          ))}
        </motion.div>
        )}
      </section>

      {loadError && (
        <p role="status" className="text-sm text-red-600">
          Some dashboard information could not be loaded.
        </p>
      )}

      {loading ? (
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3" aria-hidden="true">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <h2 className="mb-4 font-medium text-black">Recent documents</h2>
          <div className="divide-y divide-black/5">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-start gap-3"><Skeleton className="h-5 w-5" /><div><Skeleton className="mb-2 h-4 w-56" /><Skeleton className="h-3 w-40" /></div></div>
                <div className="flex items-center gap-4"><Skeleton className="h-3 w-20" /><Skeleton className="h-6 w-16 rounded-full" /></div>
              </div>
            ))}
          </div>
        </section>
        <div className="contents">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <h2 className="mb-4 font-medium text-black">Announcements</h2>
            <div className="divide-y divide-black/5">{Array.from({ length: 3 }, (_, index) => <div key={index} className="py-3"><Skeleton className="mb-2 h-4 w-full" /><Skeleton className="h-3 w-2/3" /></div>)}</div>
          </section>
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <h2 className="mb-4 font-medium text-black">Upcoming schedule</h2>
            <div className="divide-y divide-black/5">{Array.from({ length: 3 }, (_, index) => <div key={index} className="py-3"><Skeleton className="mb-2 h-4 w-full" /><Skeleton className="h-3 w-3/4" /></div>)}</div>
          </section>
        </div>
      </div>
      ) : (
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <FadeIn from="left" delay={0.15}>
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <h2 className="mb-4 font-medium text-black">Recent documents</h2>
          <div className="flex flex-col divide-y divide-black/5">
            {!loading && recentDocuments.length === 0 && (
              <p className="py-3 text-sm text-black/50">
                No documents have been submitted.
              </p>
            )}
            {recentDocuments.map((doc) => (
              <Link
                key={doc.id}
                to={`/documents/${doc.id}`}
                  className="flex flex-col justify-between gap-2 py-2.5 transition-colors hover:bg-black/[0.02] sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <FileText
                    className="mt-0.5 shrink-0 text-black/40"
                    size={18}
                  />
                  <div>
                    <p className="line-clamp-2 text-sm font-medium text-black">{doc.name}</p>
                    <p className="mt-0.5 text-xs text-black/50">
                      {doc.office} · {doc.uploader}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 pl-8 sm:pl-0">
                  <span className="text-xs text-black/40">{doc.date}</span>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyles[doc.status] || "bg-black/5 text-black/60"}`}
                  >
                    {doc.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
        </FadeIn>

        <FadeIn from="right" delay={0.15}>
        <section className="rounded-xl border border-black/10 bg-white p-5">
            <h2 className="mb-4 font-medium text-black">Announcements</h2>
            <div className="flex flex-col divide-y divide-black/5">
              {!loading && recentAnnouncements.length === 0 && (
                <p className="py-3 text-sm text-black/50">
                  No announcements yet.
                </p>
              )}
              {recentAnnouncements.map((item) => (
                <Link
                  key={item.id}
                  to={`/announcements/${item.id}`}
                  className="py-3"
                >
                  <p className="text-sm font-medium text-black">{item.title}</p>
                  <p className="mt-1 text-xs text-black/50">
                    {item.office || item.postedBy} · {item.date}
                  </p>
                </Link>
              ))}
            </div>
        </section>
        </FadeIn>

        <FadeIn from="right" delay={0.2}>
        <section className="rounded-xl border border-black/10 bg-white p-5">
            <h2 className="mb-4 font-medium text-black">Upcoming schedule</h2>
            <div className="flex flex-col divide-y divide-black/5">
              {!loading && upcomingSchedule.length === 0 && (
                <p className="py-3 text-sm text-black/50">No upcoming events.</p>
              )}
              {upcomingSchedule.map((event) => {
                const start = new Date(event.startTime);
                const end = new Date(event.endTime);
                return (
                  <div key={event.id} className="py-3">
                    <p className="text-sm font-medium text-black">{event.title}</p>
                    <p className="mt-1 text-xs text-black/50">
                      {start.toLocaleDateString()} | {start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - {end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    </p>
                    <p className="mt-1 text-xs text-black/50">{officeLabel(event.category)}</p>
                  </div>
                );
              })}
            </div>
        </section>
        </FadeIn>
      </div>
      )}

      {selectedOffice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedOffice(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="office-dialog-title"
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 w-fit min-w-11 items-center justify-center whitespace-nowrap rounded-xl bg-black/5 px-2 text-xs font-semibold text-black/70"
                  aria-hidden="true"
                >
                  {selectedOffice.icon}
                </span>
                <div>
                  <h2
                    id="office-dialog-title"
                    className="font-semibold text-black"
                  >
                    {selectedOffice.name}
                  </h2>
                  <p className="text-sm text-black/50">
                    Office activity overview
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffice(null)}
                aria-label="Close office overview"
                className="rounded-lg p-2 text-black/50 hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-black/[0.03] p-4">
                <p className="text-2xl font-semibold">
                  {staffCount(selectedOffice.value || selectedOffice.name)}
                </p>
                <p className="text-sm text-black/50">Staff assigned</p>
              </div>
              <div className="rounded-xl bg-yellow-50 p-4">
                <p className="text-2xl font-semibold text-yellow-700">
                  {pendingCount(selectedOffice.value || selectedOffice.name)}
                </p>
                <p className="text-sm text-yellow-700/70">Documents pending</p>
              </div>
            </div>
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-semibold text-black">
                Recent submissions
              </h3>
              {officeDocuments.length ? (
                <div className="divide-y divide-black/5">
                  {officeDocuments.map((doc) => (
                    <Link
                      key={doc.id}
                      to={`/documents/${doc.id}`}
                      onClick={() => setSelectedOffice(null)}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={17} className="text-black/40" />
                        <div>
                          <p className="text-sm font-medium">{doc.name}</p>
                          <p className="text-xs text-black/50">{doc.date}</p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyles[doc.status] || "bg-black/5 text-black/60"}`}
                      >
                        {doc.status}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-black/[0.03] p-3 text-sm text-black/50">
                  No submissions for this office yet.
                </p>
              )}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/documents"
                onClick={() => setSelectedOffice(null)}
                className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-black/80"
              >
                <Building2 size={16} /> View documents
              </Link>
              <Link
                to="/documents"
                onClick={() => setSelectedOffice(null)}
                className="rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-black hover:bg-black/5"
              >
                Open document requests
              </Link>
            </div>
          </section>
        </div>
      )}
      <AnimatePresence>{loading && <StreakBar />}</AnimatePresence>
    </div>
    </MotionConfig>
  );
}
