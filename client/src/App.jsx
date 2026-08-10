import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogs from "./pages/AdminLogs";

import QADashboard from "./pages/QADashboard";
import BusinessUserDashboard from "./pages/BusinessUserDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import ManagerDashboard from "./pages/PManagerDashboard";
import DeveloperDashboard from "./pages/DeveloperDashboard";
import EmployeesPage from "./pages/EmployeePage";
import ProjectsPage from "./pages/ProjectPage";
import ProjectDetail from "./pages/ProjectDetail";
import SprintDetail from "./pages/SprintDetail";
import TasksPage from "./pages/TaskPage";
import WaitingApproval from "./pages/WaitingApproval";
import Rejected from "./pages/Rejected";
import { Toaster } from "sonner";
import { useEffect, useState } from "react";
import { NotificationProvider } from "./context/NotificationContext";
import { ThemeProvider } from "./context/ThemeContext";

// ✅ AuthSuccess - UX countdown (AuthContext handles login)
function AuthSuccess() {
  const [countdown, setCountdown] = useState(2);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    console.log("🎬AuthSuccess - user ready:", user?.name, user?.role);

    if (!user) {
      console.log("❌ AuthSuccess no user - to login");
      window.location.href = "/";
      return;
    }

    if (countdown > 0) {
      console.log("⏱️ AuthSuccess countdown:", countdown);
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }

    console.log("🎯 AuthSuccess final redirect:", user.role);
    const routes = {
      ADMIN: "/admin",
      PM: "/Project-manager",
      DEVELOPER: "/developer",
      QA: "/qa",
      BUSINESS_USER: "/business",
    };
    window.location.href = routes[user.role] || "/business";
  }, [countdown, user, loading]);

  return (
    <div className="auth-success-page relative flex min-h-screen items-center justify-center overflow-hidden px-4 text-slate-900">
      <div className="flowtrack-grid absolute inset-0 opacity-20" />
      <div className="flowtrack-orb absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-indigo-500/10 blur-[90px]" />
      <div className="flowtrack-orb flowtrack-orb--delay absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-violet-500/10 blur-[110px]" />

      <div className="auth-success-panel flowtrack-success-card relative w-full max-w-md overflow-hidden rounded-[28px] border shadow-[0_28px_80px_rgba(15,23,42,0.14)]">
        <div className="h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
        <div className="px-7 py-8 text-center sm:px-9">
          <div className="flowtrack-success-icon relative mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-700 shadow-[0_16px_45px_rgba(79,70,229,0.4)]">
            <svg
              className="h-9 w-9"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth="2.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.28em] text-indigo-600">
            FlowTrack workspace
          </p>
          <h2 className="text-3xl font-black tracking-tight">
            Login successful
          </h2>
          <p className="auth-success-subtitle mt-2 text-sm text-slate-500">
            Welcome back,{" "}
            <span className="font-bold text-slate-900">
              {user?.name || "User"}
            </span>
          </p>

          <div className="auth-success-status mt-6 flex items-center gap-3 rounded-2xl border px-4 py-3 text-left">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute h-full w-full animate-ping rounded-full bg-indigo-400 opacity-60" />
              <span className="relative h-3 w-3 rounded-full bg-indigo-500" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Preparing workspace
              </p>
              <p className="text-sm font-semibold text-slate-800">
                {user?.role} dashboard
              </p>
            </div>
            <span className="ml-auto font-mono text-sm font-bold text-indigo-600">
              00:0{countdown}
            </span>
          </div>

          <div className="mt-6 overflow-hidden rounded-full bg-slate-200">
            <div className="flowtrack-progress h-1.5 rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
          </div>

          <div className="auth-success-steps mt-6 grid grid-cols-3 overflow-hidden rounded-xl border text-[10px] font-bold text-slate-500">
            <span className="border-r px-2 py-3 text-blue-600">IDENTITY</span>
            <span className="border-r px-2 py-3 text-emerald-600">
              VERIFIED
            </span>
            <span className="px-2 py-3 text-indigo-600">READY</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              {/* 🔓 Public Routes */}
              <Route path="/" element={<Login />} />
              <Route path="/waiting" element={<WaitingApproval />} />
              <Route path="/waiting-approval" element={<WaitingApproval />} />
              <Route path="/rejected" element={<Rejected />} />
              <Route path="/auth-success" element={<AuthSuccess />} />

              {/* 🔐 Protected Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/logs"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN"]}>
                    <AdminLogs />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/Project-manager"
                element={
                  <ProtectedRoute allowedRoles={["PM"]}>
                    <ManagerDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/developer"
                element={
                  <ProtectedRoute allowedRoles={["DEVELOPER"]}>
                    <DeveloperDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/qa"
                element={
                  <ProtectedRoute allowedRoles={["QA"]}>
                    <QADashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/business"
                element={
                  <ProtectedRoute allowedRoles={["BUSINESS_USER"]}>
                    <BusinessUserDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/projects"
                element={
                  <ProtectedRoute
                    allowedRoles={["PM", "ADMIN", "DEVELOPER", "QA"]}
                  >
                    <ProjectsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:id"
                element={
                  <ProtectedRoute
                    allowedRoles={["PM", "ADMIN", "DEVELOPER", "QA"]}
                  >
                    <ProjectDetail />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/sprints/:id"
                element={
                  <ProtectedRoute
                    allowedRoles={["PM", "ADMIN", "DEVELOPER", "QA"]}
                  >
                    <SprintDetail />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tasks"
                element={
                  <ProtectedRoute
                    allowedRoles={["PM", "ADMIN", "DEVELOPER", "QA"]}
                  >
                    <TasksPage />
                  </ProtectedRoute>
                }
              />

              {/* 404 Route */}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
            <Toaster richColors position="bottom-right" />
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
