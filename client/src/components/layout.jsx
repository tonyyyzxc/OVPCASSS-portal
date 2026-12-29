import { Suspense, useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import SidebarNav from "./sidebarNav";
import TopBar from "./topBar";
import GlobalSearch from "./globalSearch";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/common";
import { api, clearCache } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { cn } from "@/lib/utils";

const titles = {
  dashboard: "Dashboard",
  documents: "Documents",
  schedule: "Schedule",
  announcements: "Announcements",
  settings: "Settings",
  about: "About",
  guide: "User guide",
  legal: "Legal",
};

export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => localStorage.getItem("sidebar") !== "closed");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState(() => (localStorage.getItem("theme") === "dark" ? "dark" : "light"));
  const { user, setUser, loading, error } = useAuth();
  const section = titles[pathname.split("/")[1]];

  useEffect(() => {
    document.title = `${section ?? "Portal"} | OVPCASSS`;
    mainRef.current?.scrollTo(0, 0);
  }, [section, pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleSidebar = () => {
    localStorage.setItem("sidebar", sidebarOpen ? "closed" : "open");
    setSidebarOpen(!sidebarOpen);
  };

  const logout = async () => {
    setLoggingOut(true);
    await api("/api/auth/logout", { method: "POST" }).catch((err) => console.error("Logout failed:", err));
    clearCache();
    setUser(null);
    navigate("/");
  };

  if (loading)
    return (
      <div role="status" className="flex h-dvh flex-col items-center justify-center gap-4">
        <div aria-hidden="true" className="weave weave-in h-12 w-36 [--weave-size:24px]" />
        <span className="text-sm text-muted-foreground">Opening the portal…</span>
      </div>
    );
  if (error)
    return (
      <div className="flex h-dvh items-center justify-center">
        <EmptyState
          title="The portal isn’t responding"
          action={<Button onClick={() => window.location.reload()}>Try again</Button>}
        >
          {error.message}
        </EmptyState>
      </div>
    );
  if (!user) return <Navigate to="/" replace />;

  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="absolute top-2 left-2 z-50 -translate-y-16 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:translate-y-0"
      >
        Skip to content
      </a>

      <aside className={cn("hidden shrink-0", sidebarOpen && "md:block")}>
        <SidebarNav onLogout={logout} loggingOut={loggingOut} />
      </aside>
      <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-navy-deep/60 fade-in md:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 overscroll-contain md:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <SidebarNav onNavigate={() => setDrawerOpen(false)} onLogout={logout} loggingOut={loggingOut} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          user={user}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          onOpenDrawer={() => setDrawerOpen(true)}
          onSearch={() => setSearchOpen(true)}
          theme={theme}
          onThemeChange={setTheme}
        />
        <main ref={mainRef} id="main" tabIndex={-1} className="flex-1 overflow-y-auto outline-none [scrollbar-gutter:stable]">
          <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
            <Suspense fallback={<Skeleton className="h-10 w-64" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
