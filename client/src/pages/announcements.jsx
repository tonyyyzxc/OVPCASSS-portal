import { Plus, Calendar } from "lucide-react";

const announcements = [
  {
    title: "Reminder: Submit Q4 evaluation forms by Oct 31",
    date: "Oct 24, 2025",
    body: "All department heads are reminded to submit completed Q4 evaluation forms to the Registrar's Office before the deadline. Late submissions may delay faculty performance reviews.",
    office: "Registrar's Office",
  },
  {
    title: "Office hours suspended on Oct 28 due to faculty seminar",
    date: "Oct 23, 2025",
    body: "Academic Affairs will be closed on October 28 as staff attend a mandatory faculty development seminar. Urgent concerns may be coursed through the Dean's office.",
    office: "Academic Affairs",
  },
  {
    title: "New HR policy on leave filing now in effect",
    date: "Oct 21, 2025",
    body: "Effective immediately, all leave requests must be filed at least 3 working days in advance through the new HR portal. Emergency leaves remain exempt from this rule.",
    office: "Human Resources",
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

export default function Announcements() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-black">Announcements</h2>
        <button className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800">
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          New announcement
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Announcement feed */}
        <div className="col-span-2 flex flex-col gap-4">
          {announcements.map((a) => (
            <div
              key={a.title}
              className="bg-white border border-black/10 rounded-xl p-5"
            >
              <p className="font-semibold text-black">{a.title}</p>
              <p className="text-xs text-black/40 mt-1">{a.date}</p>
              <p className="text-sm text-black/70 mt-3 leading-relaxed">
                {a.body}
              </p>
              <p className="text-xs text-black/50 mt-3">Posted by {a.office}</p>
            </div>
          ))}
        </div>

        {/* Upcoming schedule */}
        <div className="bg-white border border-black/10 rounded-xl p-5 h-fit">
          <p className="font-medium text-black mb-4">Upcoming schedule</p>
          <div className="flex flex-col divide-y divide-black/5">
            {upcomingSchedule.map((s) => (
              <div key={s.title} className="flex items-start gap-2 py-3">
                <Calendar
                  className="w-4 h-4 text-black/40 mt-0.5"
                  strokeWidth={1.75}
                />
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
          <p className="text-xs text-black/40 mt-4 pt-3 border-t border-black/5">
            Synced from Google Calendar
          </p>
        </div>
      </div>
    </div>
  );
}
