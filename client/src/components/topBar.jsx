import { Bell, PanelLeftClose, PanelLeftOpen } from "lucide-react";

export default function TopBar({
  pageTitle,
  userName,
  userRole,
  sidebarOpen,
  onToggleSidebar,
}) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("");

  return (
    <div className="flex items-center justify-between h-17 px-6 bg-white border-b border-black/10">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1 rounded-md text-black/60 hover:bg-black/5 hover:text-black transition-colors"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="w-4.5 h-4.5" strokeWidth={1.75} />
          ) : (
            <PanelLeftOpen className="w-4.5 h-4.5" strokeWidth={1.75} />
          )}
        </button>
        <div className="flex items-center gap-1.5 text-l">
          <span className="text-black/70">OVPCASS</span>
          <span className="text-black/30">/</span>
          <span className="font-semibold text-black">{pageTitle}</span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <Bell
          className="w-5 h-5 text-black/70 cursor-pointer"
          strokeWidth={1.75}
        />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center">
            <span className="text-black text-xs font-semibold">{initials}</span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[13px] font-medium text-black">
              {userName}
            </span>
            <span className="text-[11px] text-black/50">{userRole}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
