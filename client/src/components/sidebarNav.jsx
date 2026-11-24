import {
  LayoutDashboard,
  FileText,
  Calendar,
  Megaphone,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

const navItems = [
  { id: "dashboard", title: "Dashboard", icon: LayoutDashboard },
  { id: "documents", title: "Documents", icon: FileText },
  { id: "schedule", title: "Schedule", icon: Calendar },
  { id: "announcements", title: "Announcements", icon: Megaphone },
];

function NavButton({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${
        active
          ? "bg-yellow-400/15 font-semibold text-neutral-950 dark:text-white"
          : "text-neutral-600 hover:bg-black/[0.045] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
      }`}
    >
      {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-yellow-500" />}
      <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-yellow-700 dark:text-yellow-400" : "text-current opacity-75"}`} strokeWidth={1.8} />
      <span className="flex-1">{item.title}</span>
      {active && <ChevronRight className="h-4 w-4 text-yellow-700 dark:text-yellow-400" />}
    </button>
  );
}

export default function SidebarNav({ activeId, onSelect, onLogout }) {
  return (
    <div className="flex h-full w-65 flex-col border-r border-black/[0.08] bg-white px-3 py-4 dark:border-white/[0.09] dark:bg-neutral-950">
      <div className="mb-7 flex items-center gap-2 border-b border-black/10 px-2 py-3 dark:border-white/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-black dark:bg-black">
          <span className="text-xl font-bold text-yellow-400">O</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-lg font-semibold text-black dark:text-white">OVPCASSS</span>
          <span className="text-lg font-semibold text-black dark:text-white">PORTAL</span>
        </div>
      </div>

      <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 dark:text-neutral-500">Workspace</div>
      <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => (
          <NavButton key={item.id} item={item} active={activeId === item.id} onClick={() => onSelect(item.id)} />
        ))}
      </nav>

      <div className="mb-3 rounded-xl border border-black/[0.06] bg-neutral-50 px-3 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
        <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">Need a hand?</div>
        <div className="mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">Your office portal, all in one place.</div>
      </div>
      <div className="flex flex-col gap-1 border-t border-black/[0.08] pt-3 dark:border-white/[0.09]">
        <NavButton item={{ id: "settings", title: "Settings", icon: Settings }} active={activeId === "settings"} onClick={() => onSelect("settings")} />
        <button type="button" onClick={onLogout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-neutral-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-neutral-400 dark:hover:bg-red-400/10 dark:hover:text-red-300">
          <LogOut className="h-[18px] w-[18px] opacity-75" strokeWidth={1.8} />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
}
