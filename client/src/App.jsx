import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";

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

// ✅ AuthSuccess - UX countdown (AuthContext handles login)
function AuthSuccess() {
  const [countdown, setCountdown] = useState(6);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    console.log("🎬 AuthSuccess - user ready:", user?.name, user?.role);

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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-slate-800" />

        <div className="p-8 text-center">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center mx-auto shadow-xl mb-6">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            Microsoft Login Successful!
          </h2>

          <p className="text-slate-600 mt-3">Welcome {user?.name || "User"}</p>

          <p className="text-sm text-slate-500 mt-1">
            Preparing your {user?.role} dashboard securely
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="w-8 h-8 border-[3px] border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-sm text-slate-600 font-medium">
              Redirecting in {countdown}s...
            </span>
          </div>

          <div className="mt-6 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-700 transition-all duration-1000"
              style={{ width: `${((6 - countdown) / 6) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 mt-6 text-[11px]">
            <div className="rounded-xl bg-blue-50 text-blue-700 py-2 font-semibold">
              🔵 Microsoft
            </div>
            <div className="rounded-xl bg-emerald-50 text-emerald-700 py-2 font-semibold">
              ✅ Verified
            </div>
            <div className="rounded-xl bg-indigo-50 text-indigo-700 py-2 font-semibold">
              🎯 Dashboard
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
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
          <Toaster richColors position="top-right" />
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
