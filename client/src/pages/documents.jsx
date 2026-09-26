import { Search, MoreVertical, Upload } from "lucide-react";

const documents = [
  {
    name: "SF-7 Form — Faculty Evaluation.pdf",
    office: "Registrar's Office",
    uploader: "Luisa Reyes",
    date: "Oct 24, 2025",
    status: "Pending",
  },
  {
    name: "Budget Proposal Q4 2025.xlsx",
    office: "Finance Office",
    uploader: "James Ong",
    date: "Oct 23, 2025",
    status: "Approved",
  },
  {
    name: "Enrollment Summary — AY 2025-26.docx",
    office: "Admissions Office",
    uploader: "Carla Mendez",
    date: "Oct 22, 2025",
    status: "Approved",
  },
  {
    name: "Counseling Report — Oct 2025.pdf",
    office: "Guidance Office",
    uploader: "Ana Reyes",
    date: "Oct 21, 2025",
    status: "Rejected",
  },
  {
    name: "Faculty Loading Sheet — S2.xlsx",
    office: "Academic Affairs",
    uploader: "Ben Torres",
    date: "Oct 20, 2025",
    status: "Pending",
  },
  {
    name: "Leave Form — October batch.pdf",
    office: "Human Resources",
    uploader: "Rachel Sia",
    date: "Oct 19, 2025",
    status: "Approved",
  },
  {
    name: "Admission Test Results — Nov 2025.xlsx",
    office: "Admissions Office",
    uploader: "Carla Mendez",
    date: "Oct 18, 2025",
    status: "Pending",
  },
  {
    name: "Department Budget Summary FY2025.docx",
    office: "Finance Office",
    uploader: "James Ong",
    date: "Oct 17, 2025",
    status: "Approved",
  },
];

const statusStyles = {
  Pending: "bg-yellow-50 text-yellow-700",
  Approved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

export default function Documents() {
  return (
    <div className="flex flex-col gap-4">
      {/* Search + filters + upload */}
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 bg-white border border-black/10 rounded-lg px-3 h-10">
          <Search className="w-4 h-4 text-black/40" strokeWidth={1.75} />
          <input
            type="text"
            placeholder="Search documents..."
            className="flex-1 text-sm outline-none placeholder:text-black/40"
          />
        </div>

        <select className="bg-white border border-black/10 rounded-lg px-3 h-10 text-sm text-black/70 outline-none">
          <option>All offices</option>
          <option>Registrar's Office</option>
          <option>Finance Office</option>
          <option>Guidance Office</option>
          <option>Academic Affairs</option>
          <option>Human Resources</option>
          <option>Admissions Office</option>
        </select>

        <select className="bg-white border border-black/10 rounded-lg px-3 h-10 text-sm text-black/70 outline-none">
          <option>All statuses</option>
          <option>Pending</option>
          <option>Approved</option>
          <option>Rejected</option>
        </select>

        <button className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800">
          <Upload className="w-4 h-4" strokeWidth={1.75} />
          Upload to Drive
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-black/10 rounded-xl overflow-hidden">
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
          {documents.map((doc) => (
            <div
              key={doc.name}
              className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_40px] gap-4 items-center px-5 py-3.5"
            >
              <div className="flex items-center gap-2">
                <span className="text-green-600 text-sm">▲</span>
                <span className="text-sm text-blue-700 font-medium">
                  {doc.name}
                </span>
              </div>
              <div>
                <p className="text-sm text-blue-700">{doc.office}</p>
                <p className="text-xs text-black/40">{doc.uploader}</p>
              </div>
              <span className="text-sm text-black/60">{doc.date}</span>
              <span
                className={`text-xs font-medium px-2 py-1 rounded-full w-fit ${statusStyles[doc.status]}`}
              >
                {doc.status}
              </span>
              <MoreVertical
                className="w-4 h-4 text-black/40 cursor-pointer"
                strokeWidth={1.75}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 px-5 py-3 border-t border-black/10">
          <span className="text-green-600 text-sm">▲</span>
          <span className="text-xs text-black/50">
            Files are stored in your school's shared Google Drive folder
          </span>
        </div>
      </div>
    </div>
  );
}
