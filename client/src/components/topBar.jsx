import { Bell, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AnimatedThemeToggle } from "@/components/ui/animated-theme-toggle";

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
  darkMode,
  onToggleDarkMode,
}) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("");

  return (
    <div className="flex items-center justify-between h-17 px-6 bg-white dark:bg-neutral-900 border-b border-black/10 dark:border-white/10">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1 rounded-md text-black/60 dark:text-white/60 hover:bg-black/5 dark:hover:bg-white/10 hover:text-black dark:hover:text-white transition-colors"
        >
          {sidebarOpen ? (
            <PanelLeftClose
              className="w-4.5 h-4.5 cursor-pointer"
              strokeWidth={1.75}
            />
          ) : (
            <PanelLeftOpen
              className="w-4.5 h-4.5 cursor-pointer"
              strokeWidth={1.75}
            />
          )}
        </button>
        <div className="flex items-center gap-1.5 text-lg">
          <span className="text-black/70 dark:text-white/70">OVPCASSS</span>
          <span className="text-black/30 dark:text-white/30">/</span>
          <span className="font-semibold text-black dark:text-white">
            {pageTitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <AnimatedThemeToggle
          isDark={darkMode}
          onToggle={onToggleDarkMode}
          className="h-auto p-0 border-0 bg-transparent hover:bg-transparent text-black/70 dark:text-white/70 cursor-pointer"
        />
        <Bell
          className="w-5 h-5 text-black/70 dark:text-white/70 cursor-pointer"
          strokeWidth={1.75}
        />
        <div className="relative group flex items-center gap-2 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center overflow-hidden">
            {userPicture ? (
              <img
                src={userPicture}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-black text-xs font-semibold">
                {initials}
              </span>
            )}
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[13px] font-medium text-black dark:text-white">
              {userName}
            </span>
            <span className="text-[11px] text-black/50 dark:text-white/50">
              {userRole}
            </span>
          </div>

          {/* Hover card */}
          <div className="absolute right-0 top-full pt-3 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity">
            <div className="w-64 rounded-xl bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 shadow-lg p-5 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-yellow-400 flex items-center justify-center overflow-hidden">
                {userPicture ? (
                  <img
                    src={userPicture}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-black text-lg font-semibold">
                    {initials}
                  </span>
                )}
              </div>
              <span className="mt-3 text-sm font-semibold text-black dark:text-white">
                {userName}
              </span>
              <span className="text-xs text-black/60 dark:text-white/60">
                {userEmail}
              </span>
              <span className="text-xs text-black/50 dark:text-white/50">
                {userRoleOnly}
              </span>
              <button
                onClick={onViewProfile}
                className="mt-4 w-full rounded-md bg-yellow-400 py-2 text-sm font-medium text-black hover:bg-yellow-300 transition-colors cursor-pointer"
              >
                View Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
