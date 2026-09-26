import { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import SidebarNav from "./sidebarNav";
import TopBar from "./topBar";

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

  useEffect(() => {
    document.title = `${titleMap[activeId] || "Dashboard"} | OVPCASS`;
  }, [activeId]);

  const handleSelect = (id) => navigate(`/${id}`);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div className="flex h-screen">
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
          userName="Maria Cruz"
          userRole="Evaluator · Registrar's Office"
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <div className="flex-1 overflow-y-auto bg-black/2 p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
