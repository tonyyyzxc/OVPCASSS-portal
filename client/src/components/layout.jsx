import { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import SidebarNav from "./sidebarNav";
import TopBar from "./topBar";
import { fadeTransition, StreakBar } from "./loading";
import { useAuth } from "../lib/authContext";

const API_URL = import.meta.env.VITE_API_URL;

const titleMap = {
  dashboard: "Dashboard",
  documents: "Documents",
  schedule: "Schedule",
  announcements: "Announcements",
  settings: "Settings",
};

const DESKTOP_QUERY = "(min-width: 48rem)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const SIDEBAR_WIDTH = "16.25rem";
const SIDEBAR_OFFSET = "-16.25rem";
const SIDEBAR_TRANSITION = { duration: 0.22, ease: "easeOut" };
const MOBILE_BACKDROP_TRANSITION = { duration: 0.2, ease: "easeOut" };
const REDUCED_TRANSITION = { duration: 0 };

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeId = location.pathname.replace("/", "") || "dashboard";
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(DESKTOP_QUERY).matches,
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => window.matchMedia(DESKTOP_QUERY).matches,
  );
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  const [loggingOut, setLoggingOut] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark",
  );
  const { user, setUser, loading } = useAuth();
  const sidebarTransition = reduceMotion
    ? REDUCED_TRANSITION
    : SIDEBAR_TRANSITION;
  const backdropTransition = reduceMotion
    ? REDUCED_TRANSITION
    : MOBILE_BACKDROP_TRANSITION;

  useEffect(() => {
    document.title = `${titleMap[activeId] || "Dashboard"} | OVPCASSS`;
  }, [activeId]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const handleMediaChange = (event) => {
      setIsDesktop(event.matches);
      setSidebarOpen(event.matches);
    };

    media.addEventListener("change", handleMediaChange);
    return () => media.removeEventListener("change", handleMediaChange);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const handleMediaChange = (event) => setReduceMotion(event.matches);

    media.addEventListener("change", handleMediaChange);
    return () => media.removeEventListener("change", handleMediaChange);
  }, []);

  useEffect(() => {
    if (isDesktop || !sidebarOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDesktop, sidebarOpen]);

  const handleSelect = (id) => {
    if (!isDesktop) setSidebarOpen(false);
    navigate(`/${id}`);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout failed:", err);
    }

    window.setTimeout(() => {
      setUser(null);
      navigate("/");
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p role="status" className="text-sm text-black/50">
          Loading...
        </p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="flex h-screen"
        animate={{ opacity: loggingOut ? 0 : 1 }}
        transition={fadeTransition}
      >
        <motion.aside
          className="fixed inset-y-0 left-0 z-40 hidden w-65 md:block"
          initial={false}
          animate={{ x: sidebarOpen ? 0 : SIDEBAR_OFFSET }}
          transition={sidebarTransition}
          inert={!sidebarOpen}
          aria-hidden={!sidebarOpen}
        >
          <SidebarNav
            activeId={activeId}
            onSelect={handleSelect}
            onLogout={handleLogout}
          />
        </motion.aside>

        <motion.div
          className="flex flex-1 flex-col"
          initial={false}
          animate={{
            marginLeft: isDesktop && sidebarOpen ? SIDEBAR_WIDTH : 0,
          }}
          transition={sidebarTransition}
        >
          <TopBar
            pageTitle={titleMap[activeId] || "Dashboard"}
            userName={user?.name || user?.email || ""}
            userEmail={user?.email || ""}
            userRole={[user?.role, user?.office].filter(Boolean).join(" · ")}
            userRoleOnly={user?.role || ""}
            userPicture={user?.picture}
            onViewProfile={() => navigate("/settings")}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
            theme={darkMode ? "dark" : "light"}
            onThemeChange={(theme) => setDarkMode(theme === "dark")}
          />
          <div className="flex-1 overflow-y-auto bg-black/2 dark:bg-black p-6">
            <Outlet />
          </div>
        </motion.div>

        <AnimatePresence>
          {!isDesktop && sidebarOpen && (
            <motion.div
              key="mobile-sidebar"
              className="fixed inset-0 z-50 md:hidden"
            >
              <motion.div
                className="absolute inset-0 bg-black/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={backdropTransition}
                onClick={() => setSidebarOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Navigation"
                className="relative h-full w-65"
                initial={{ x: reduceMotion ? 0 : "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: reduceMotion ? 0 : "-100%" }}
                transition={sidebarTransition}
                inert={!sidebarOpen}
                aria-hidden={!sidebarOpen}
              >
                <SidebarNav
                  activeId={activeId}
                  onSelect={handleSelect}
                  onLogout={handleLogout}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>{loggingOut && <StreakBar />}</AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
}
