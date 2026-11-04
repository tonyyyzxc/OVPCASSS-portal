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

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeId = location.pathname.replace("/", "") || "dashboard";
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark",
  );
  const { user, setUser, loading } = useAuth();

  useEffect(() => {
    document.title = `${titleMap[activeId] || "Dashboard"} | OVPCASSS`;
  }, [activeId]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const handleSelect = (id) => navigate(`/${id}`);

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
    <motion.div className="flex h-screen" animate={{ opacity: loggingOut ? 0 : 1 }} transition={fadeTransition}>
      {sidebarOpen && (
        <SidebarNav
          activeId={activeId}
          onSelect={handleSelect}
          onLogout={handleLogout}
        />
      )}
      <div className="flex-1 flex flex-col">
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
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
        />
        <div className="flex-1 overflow-y-auto bg-black/2 dark:bg-black p-6">
          <Outlet />
        </div>
      </div>
    </motion.div>
    <AnimatePresence>{loggingOut && <StreakBar />}</AnimatePresence>
    </MotionConfig>
  );
}
