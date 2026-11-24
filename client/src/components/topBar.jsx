import { PanelLeftClose, PanelLeftOpen, ChevronDown } from "lucide-react";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";

export default function TopBar({
  pageTitle,
  userName,
  userEmail,
  userRole,
  userRoleOnly,
  userPicture,
  onViewProfile,
  sidebarOpen,
  onToggleSidebar,
  theme,
  onThemeChange,
}) {
  const initials = userName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-[4.25rem] shrink-0 items-center justify-between border-b border-black/[0.08] bg-white/95 px-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-neutral-950/95 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Open sidebar"}
          aria-expanded={sidebarOpen}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-black/[0.05] hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
        >
          {sidebarOpen ? <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.8} /> : <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.8} />}
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm sm:text-[15px]">
          <span className="hidden shrink-0 text-neutral-400 sm:inline dark:text-neutral-500">OVPCASSS</span>
          <span className="hidden text-neutral-300 sm:inline dark:text-neutral-700">/</span>
          <span className="truncate font-semibold text-neutral-950 dark:text-white">{pageTitle}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <AnimatedThemeToggler
          theme={theme}
          onThemeChange={onThemeChange}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-transparent p-0 text-neutral-500 transition-colors hover:bg-black/[0.05] hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white [&_svg]:size-[18px]"
        />

        <div className="group relative">
          <button type="button" onClick={onViewProfile} className="group flex items-center gap-2 rounded-xl py-1 pl-1 pr-1.5 text-left transition-colors hover:bg-black/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 dark:hover:bg-white/[0.06] sm:gap-2.5 sm:pr-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-yellow-400 ring-2 ring-white dark:ring-neutral-950">
              {userPicture ? (
                <img src={userPicture} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              ) : (
                <span className="text-[11px] font-bold text-neutral-950">{initials || "U"}</span>
              )}
            </span>
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className="max-w-40 truncate text-xs font-semibold text-neutral-900 dark:text-white">{userName}</span>
              <span className="mt-1 max-w-40 truncate text-[10px] text-neutral-500 dark:text-neutral-400">{userRole || userEmail}</span>
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-neutral-400 sm:block" />
          </button>
            <div className="invisible absolute right-0 top-full z-50 w-64 translate-y-1 pt-2 opacity-0 transition-all group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 sm:group-hover:visible sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
            <div className="flex flex-col items-center rounded-2xl border border-black/[0.08] bg-white p-5 text-center shadow-xl shadow-black/10 dark:border-white/[0.1] dark:bg-neutral-900 dark:shadow-black/30">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-yellow-400">
                {userPicture ? <img src={userPicture} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <span className="font-bold text-neutral-950">{initials || "U"}</span>}
              </div>
              <span className="mt-3 max-w-full truncate text-sm font-semibold text-neutral-950 dark:text-white">{userName}</span>
              <span className="mt-1 max-w-full truncate text-xs text-neutral-500 dark:text-neutral-400">{userEmail}</span>
              <span className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{userRoleOnly}</span>
              <button type="button" onClick={onViewProfile} className="mt-4 min-h-10 w-full rounded-lg bg-yellow-400 px-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900">View profile</button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
