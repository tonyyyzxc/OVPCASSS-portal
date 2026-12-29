import { lazy } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { MotionConfig } from "motion/react";
import Login from "./pages/login";
import Layout from "./components/layout";
import { AuthProvider } from "./lib/auth";
import { FeedbackProvider } from "./components/feedback";

const Dashboard = lazy(() => import("./pages/dashboard"));
const Documents = lazy(() => import("./pages/documents"));
const DocumentDetail = lazy(() => import("./pages/documentDetail"));
const Schedule = lazy(() => import("./pages/schedule"));
const Announcements = lazy(() => import("./pages/announcements"));
const AnnouncementDetail = lazy(() => import("./pages/announcementDetail"));
const Settings = lazy(() => import("./pages/settings"));
const About = lazy(() => import("./pages/about"));
const UserGuide = lazy(() => import("./pages/userGuide"));

function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <FeedbackProvider>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/documents" element={<Documents />} />
                <Route path="/documents/:id" element={<DocumentDetail />} />
                <Route path="/schedule" element={<Schedule />} />
                <Route path="/announcements" element={<Announcements />} />
                <Route path="/announcements/:id" element={<AnnouncementDetail />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/about" element={<About />} />
                <Route path="/guide" element={<UserGuide />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </FeedbackProvider>
        </AuthProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}

export default App;
