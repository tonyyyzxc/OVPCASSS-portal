import { Bell, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AnimatedThemeToggle } from "@/components/ui/animated-theme-toggle";

export default function TopBar({
  pageTitle,
  userName,
  userRole,
  userPicture,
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
        <div className="flex items-center gap-1.5 text-l">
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
        <div className="flex items-center gap-2">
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
        </div>
      </div>
    </div>
  );
}
