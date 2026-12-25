import { NavLink } from "react-router-dom";
import { Calendar, FileText, LayoutDashboard, LogOut, Megaphone, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import packageJson from "../../package.json";

const navItems = [
  { to: "/dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/documents", title: "Documents", icon: FileText },
  { to: "/schedule", title: "Schedule", icon: Calendar },
  { to: "/announcements", title: "Announcements", icon: Megaphone },
];

const itemClass =
  "flex h-11 w-full items-center gap-3 rounded-md px-3 text-[15px] transition-colors [&_svg]:size-[18px]";
const restClass = "text-white/75 hover:bg-white/8 hover:text-white";

function NavItem({ to, title, icon: Icon, onNavigate }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(itemClass, isActive ? "bg-marigold font-semibold text-navy" : restClass)
      }
    >
      <Icon aria-hidden="true" strokeWidth={1.8} />
      {title}
    </NavLink>
  );
}

// Navy in both themes, so the portal keeps one recognisable edge.
export default function SidebarNav({ onNavigate, onLogout, loggingOut }) {
  return (
    <div className="flex h-full w-62 flex-col bg-navy text-white">
      <div aria-hidden="true" className="weave h-16 shrink-0 [--weave-size:32px]" />
      <div aria-hidden="true" className="selvage mx-3 mt-2" />
      <div className="px-6 pt-5 pb-6">
        <p translate="no" className="font-display text-2xl leading-none font-bold tracking-tight">
          OVPCASSS
        </p>
        <p className="mt-1.5 text-[13px] leading-snug text-white/65">
          Culture, Arts, Sports and Student Services
        </p>
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3">
        {navItems.map((item) => (
          <NavItem key={item.to} {...item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="flex flex-col gap-1 p-3">
        <NavItem to="/settings" title="Settings" icon={Settings} onNavigate={onNavigate} />
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className={cn(itemClass, restClass)}
        >
          <LogOut aria-hidden="true" strokeWidth={1.8} />
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
        <NavLink
          to="/about"
          onClick={onNavigate}
          className="mx-3 mt-2 flex min-h-11 items-center justify-center rounded-md text-[12px] text-white/45 transition-colors hover:bg-white/8 hover:text-white"
        >
          <span>Version {packageJson.version}</span>
        </NavLink>
      </div>
    </div>
  );
}
