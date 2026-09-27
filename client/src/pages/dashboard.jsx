const offices = [
  { name: "Registrar's Office", icon: "📋", staff: 8, pending: 4 },
  { name: "Finance Office", icon: "💰", staff: 5, pending: 2 },
  { name: "Guidance Office", icon: "🧭", staff: 4, pending: 1 },
  { name: "Academic Affairs", icon: "🎓", staff: 11, pending: 6 },
  { name: "Human Resources", icon: "👥", staff: 6, pending: 3 },
  { name: "Admissions Office", icon: "📝", staff: 7, pending: 5 },
];

const recentDocuments = [
  {
    name: "SF-7 Form — Faculty Evaluation.pdf",
    office: "Registrar's Office",
    uploader: "Luisa Reyes",
    time: "2 hours ago",
    status: "Pending",
  },
  {
    name: "Budget Proposal Q4 2025.xlsx",
    office: "Finance Office",
    uploader: "James Ong",
    time: "Yesterday",
    status: "Approved",
  },
  {
    name: "Enrollment Summary — AY 2025-26.docx",
    office: "Admissions Office",
    uploader: "Carla Mendez",
    time: "2 days ago",
    status: "Approved",
  },
  {
    name: "Counseling Report — Oct 2025.pdf",
    office: "Guidance Office",
    uploader: "Ana Reyes",
    time: "3 days ago",
    status: "Rejected",
  },
  {
    name: "Faculty Loading Sheet — S2.xlsx",
    office: "Academic Affairs",
    uploader: "Ben Torres",
    time: "4 days ago",
    status: "Pending",
  },
];

const announcements = [
  {
    title: "Reminder: Submit Q4 evaluation forms by Oct 31",
    office: "Registrar's Office",
    date: "Oct 24, 2025",
  },
  {
    title: "Office hours suspended on Oct 28 due to faculty seminar",
    office: "Academic Affairs",
    date: "Oct 23, 2025",
  },
  {
    title: "New HR policy on leave filing now in effect",
    office: "Human Resources",
    date: "Oct 21, 2025",
  },
];

const upcomingSchedule = [
  {
    title: "Quarterly faculty evaluation",
    date: "Oct 31, 2025",
    time: "9:00–11:00 AM",
  },
  { title: "Budget review meeting", date: "Nov 4, 2025", time: "2:00–3:30 PM" },
  {
    title: "Enrollment validation — AY 2025-26",
    date: "Nov 7, 2025",
    time: "8:00–12:00 PM",
  },
];

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

export default function Dashboard() {
  return (
    <div className="flex flex-col gap-6">
      {/* Office cards */}
      <div className="grid grid-cols-3 gap-4">
        {offices.map((office) => (
          <div
            key={office.name}
            className="bg-white border border-black/10 rounded-xl p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-lg bg-black/5 flex items-center justify-center text-lg">
                {office.icon}
              </div>
              <span className="text-xs font-medium bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full">
                {office.pending} pending
              </span>
            </div>
            <p className="font-medium text-black text-sm mb-3">{office.name}</p>
            <div className="flex gap-6">
              <div>
                <p className="text-lg font-semibold text-black">
                  {office.staff}
                </p>
                <p className="text-xs text-black/50">Staff assigned</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-yellow-600">
                  {office.pending}
                </p>
                <p className="text-xs text-black/50">Docs pending</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom section */}
      <div className="grid grid-cols-3 gap-6">
        {/* Recent documents */}
        <div className="col-span-2 bg-white border border-black/10 rounded-xl p-5">
          <p className="font-medium text-black mb-4">Recent documents</p>
          <div className="flex flex-col divide-y divide-black/5">
            {recentDocuments.map((doc) => (
              <div
                key={doc.name}
                className="flex items-center justify-between py-3"
              >
                <div className="flex items-start gap-3">
                  <span className="text-black/40 mt-0.5">📄</span>
                  <div>
                    <p className="text-sm font-medium text-black">{doc.name}</p>
                    <p className="text-xs text-black/50">
                      {doc.office} · {doc.uploader}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-black/40">{doc.time}</span>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full ${statusStyles[doc.status]}`}
                  >
                    {doc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Announcements + schedule */}
        <div className="flex flex-col gap-6">
          <div className="bg-white border border-black/10 rounded-xl p-5">
            <p className="font-medium text-black mb-4">Announcements</p>
            <div className="flex flex-col divide-y divide-black/5">
              {announcements.map((a) => (
                <div key={a.title} className="py-3">
                  <p className="text-sm font-medium text-black dark:text-white">
                    {a.title}
                  </p>
                  <p className="text-xs text-black/50 mt-1">
                    {a.office} · {a.date}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-black/10 rounded-xl p-5">
            <p className="font-medium text-black mb-4">Upcoming schedule</p>
            <div className="flex flex-col divide-y divide-black/5">
              {upcomingSchedule.map((s) => (
                <div key={s.title} className="flex items-start gap-2 py-3">
                  <span className="text-black/40 mt-0.5">📅</span>
                  <div>
                    <p className="text-sm font-medium text-black dark:text-white">
                      {s.title}
                    </p>
                    <p className="text-xs text-black/50">
                      {s.date} · {s.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
