import { useNavigate } from "react-router-dom";
import { LogOut, Menu, PanelLeft, Search, UserRound } from "lucide-react";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/common";
import { officeShort } from "@/lib/offices";
import { cn } from "@/lib/utils";

const iconButton =
  "flex size-10 shrink-0 items-center justify-center rounded-md bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-[18px]";

const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);

export default function TopBar({ user, sidebarOpen, onToggleSidebar, onOpenDrawer, onSearch, theme, onThemeChange, onLogout }) {
  const navigate = useNavigate();
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-card px-3 sm:px-5">
      <button type="button" onClick={onOpenDrawer} aria-label="Open navigation" className={cn(iconButton, "md:hidden")}>
        <Menu aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? "Hide navigation" : "Show navigation"}
        aria-expanded={sidebarOpen}
        className={cn(iconButton, "hidden md:flex")}
      >
        <PanelLeft aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onSearch}
        className="flex h-10 max-w-md min-w-0 flex-1 items-center gap-2.5 rounded-md border border-input px-3 text-left text-sm text-muted-foreground transition-colors hover:border-ring"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">Search the portal</span>
        <kbd className="ml-auto hidden font-sans text-xs sm:block">{isMac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <AnimatedThemeToggler
          theme={theme}
          onThemeChange={onThemeChange}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          className={iconButton}
        />
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-md p-1 pr-2 text-left transition-colors hover:bg-muted">
            <Avatar name={user.name || user.email} src={user.picture} />
            <span className="hidden max-w-44 min-w-0 leading-tight sm:block">
              <span className="block truncate text-sm font-semibold">{user.name || user.email}</span>
              <span className="block truncate text-[13px] text-muted-foreground">
                {officeShort(user.office)} {user.role}
              </span>
            </span>
            <span className="sr-only">Account menu</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <p className="truncate px-2 py-1.5 text-[13px] text-muted-foreground">{user.email}</p>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 py-2" onSelect={() => navigate("/settings")}>
              <UserRound className="size-4" /> Profile and password
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2 py-2" onSelect={onLogout}>
              <LogOut className="size-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
