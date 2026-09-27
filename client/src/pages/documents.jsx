import { useState } from "react";
import { Search, MoreVertical, Upload } from "lucide-react";
import FilterDropdown from "@/components/FilterDropdown";
import { cn } from "@/lib/utils";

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

export default function Documents() {
  const [officeFilter, setOfficeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = documents.filter((doc) => {
    if (officeFilter !== "all" && doc.office !== officeFilter) return false;
    if (statusFilter !== "all" && doc.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 bg-white border border-black/10 rounded-lg px-3 h-10">
          <Search className="w-4 h-4 text-black/40" strokeWidth={1.75} />
          <input
            type="text"
            placeholder="Search documents..."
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

        <button className="flex items-center gap-2 bg-black text-white rounded-lg px-4 h-10 text-sm font-medium hover:bg-neutral-800">
          <Upload className="w-4 h-4" strokeWidth={1.75} />
          Upload to Drive
        </button>
      </div>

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
          {filtered.map((doc) => (
            <div
              key={doc.name}
              className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_40px] gap-4 items-center px-5 py-3.5"
            >
              <div className="flex items-center gap-2">
                <span className="text-green-600 text-sm">▲</span>
                <span className="text-sm text-blue-700 font-medium hover:underline cursor-pointer">
                  {doc.name}
                </span>
              </div>
              <div>
                <p className="text-sm text-black dark:text-white">
                  {doc.office}
                </p>
                <p className="text-xs text-black/40">{doc.uploader}</p>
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
