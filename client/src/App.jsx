import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/login";
import Layout from "./components/layout";
import Dashboard from "./pages/dashboard";
import Documents from "./pages/documents";
import Schedule from "./pages/schedule";
import Announcements from "./pages/announcements";
import Settings from "./pages/settings";
import DocumentDetail from "./pages/documentDetail";
import AnnouncementDetail from "./pages/announcementDetail";
import { AuthProvider } from "./lib/auth";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/documents/:id" element={<DocumentDetail />} />
            <Route path="/announcements/:id" element={<AnnouncementDetail />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
