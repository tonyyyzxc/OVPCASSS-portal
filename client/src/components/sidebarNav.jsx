import {
  LayoutDashboard,
  FileText,
  Calendar,
  Megaphone,
  Settings,
  LogOut,
} from "lucide-react";

const navItems = [
  {
    id: "dashboard",
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
  },
  { id: "documents", title: "Documents", icon: FileText, path: "/documents" },
  { id: "schedule", title: "Schedule", icon: Calendar, path: "/schedule" },
  {
    id: "announcements",
    title: "Announcements",
    icon: Megaphone,
    path: "/announcements",
  },
];

export default function SidebarNav({ activeId, onSelect, onLogout }) {
  return (
    <div className="flex flex-col w-65 h-full bg-white border-r border-black/10 p-4">
      <div className="flex items-center gap-2 px-2 py-3 mb-6 border-b border-black/10">
        <div className="w-9 h-9 rounded-md bg-black flex items-center justify-center">
          <span className="text-yellow-400 font-bold text-xl">O</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-semibold text-black text-lg">OVPCASSS</span>
          <span className="font-semibold text-black text-lg">PORTAL</span>
        </div>
      </div>

      <div className="flex flex-col gap-1 flex-1">
        {navItems.map((item) => {
          const isActive = activeId === item.id;
          return (
            <div
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md cursor-pointer transition-colors select-none
                ${
                  isActive
                    ? "bg-yellow-50 text-black font-medium  border-yellow-400"
                    : "text-black/60 hover:bg-black/5 hover:text-black"
                }`}
            >
              <item.icon className="w-5 h-5" strokeWidth={1.75} />
              <span className="text-[16px]">{item.title}</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 pt-3 border-t border-black/10">
        <div
          onClick={() => onSelect("settings")}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-md cursor-pointer transition-colors select-none
            ${
              activeId === "settings"
                ? "bg-yellow-50 text-black font-medium  border-yellow-400"
                : "text-black/60 hover:bg-black/5 hover:text-black"
            }`}
        >
          <Settings className="w-5 h-5" strokeWidth={1.75} />
          <span className="text-[16px]">Settings</span>
        </div>

        <div
          onClick={onLogout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-md cursor-pointer transition-colors select-none text-black/60 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="w-5 h-5" strokeWidth={1.75} />
          <span className="text-[16px]">Log out</span>
        </div>
      </div>
    </div>
  );
}
