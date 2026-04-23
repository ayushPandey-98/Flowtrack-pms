import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { NotificationProvider } from "../context/NotificationContext";
import NotificationBell from "../components/NotificationBell";
import ProjectsPage from "./ProjectPage";
import EmployeesPage from "./EmployeePage";
import SprintPage from "./SprintPage";
import { toast } from "sonner";
import { useNotifications } from "../context/NotificationContext.jsx";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Dashboard: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  ),
  Projects: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Sprints: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  Employees: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tasks: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <polyline points="3 6 4 7 6 5" />
      <polyline points="3 12 4 13 6 11" />
      <polyline points="3 18 4 19 6 17" />
    </svg>
  ),
  Bug: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 2l1.88 1.88" />
      <path d="M14.12 3.88L16 2" />
      <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
      <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z" />
      <path d="M12 20v-9" />
      <path d="M6.53 9C4.6 8.8 3 7.1 3 5" />
      <path d="M6 13H2" />
      <path d="M3 21c0-2.1 1.7-3.9 3.8-4" />
      <path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" />
      <path d="M22 13h-4" />
      <path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
    </svg>
  ),
  Settings: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2" />
    </svg>
  ),
  Logout: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
  User: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Shield: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Activity: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  Check: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
};

// ── Donut Chart ───────────────────────────────────────────────────────────────
function DonutChart({ value, total, label, color = "#0f172a" }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = 32;
  const cx = 40;
  const cy = 40;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center">
      <svg width="80" height="80" viewBox="0 0 80 80">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="8"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
        />
        <text
          x="40"
          y="44"
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>

      <p className="text-xs text-slate-500 mt-1 text-center">{label}</p>
    </div>
  );
}

// ── Horizontal bar ────────────────────────────────────────────────────────────
function HBar({ label, count, total, color }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-slate-600">{label}</span>
        <span className="text-xs font-bold text-slate-800">{count}</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-1.5">
        <div
          className="h-1.5 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    admin: "bg-red-50 text-red-700 border border-red-200",
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    ok: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${styles[variant] || "bg-slate-50 text-slate-600 border border-slate-200"}`}
    >
      {label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({
    projects: [],
    employees: [],
    tasks: [],
    bugs: [],
  });

  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationFilter, setNotificationFilter] = useState("all");

  const {
    notifications,
    unreadCount,
    loading: notifLoading,
    fetchNotifications,
    markAsRead,
    clearAll,
  } = useNotifications();

  useEffect(() => {
    window.history.replaceState(null, "", window.location.href);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const [projectRes, employeeRes, taskRes, bugRes] = await Promise.all([
          API.get("/projects").catch(() => ({ data: [] })),
          API.get("/users").catch(() => ({ data: [] })),
          API.get("/tasks").catch(() => ({ data: [] })),
          API.get("/bugs").catch(() => ({ data: [] })),
        ]);
        setStats({
          projects: projectRes.data || [],
          employees: employeeRes.data || [],
          tasks: taskRes.data?.data || taskRes.data || [],
          bugs: bugRes.data?.data || bugRes.data || [],
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleLogout = () => {
    toast.custom((t) => (
      <div className="w-[360px] rounded-3xl border border-slate-200 bg-white shadow-2xl p-5">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-bold text-slate-900">
              Logout Account?
            </h3>

            <p className="text-xs text-slate-500 mt-1 leading-5">
              Are you sure you want to sign out from your account?
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex gap-2">
          <button
            onClick={() => toast.dismiss(t)}
            className="flex-1 h-10 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Cancel
          </button>

          <button
            onClick={() => {
              toast.dismiss(t);
              toast.success("Logged out successfully");

              setTimeout(() => {
                logout();
                navigate("/");
              }, 600);
            }}
            className="flex-1 h-10 rounded-2xl bg-slate-900 text-white text-sm font-semibold hover:bg-black transition"
          >
            Logout
          </button>
        </div>
      </div>
    ));
  };

  // Derived metrics
  const today = new Date();
  const m = {
    totalProjects: stats.projects.length,
    activeProjects: stats.projects.filter((p) => p.status === "Active").length,
    totalUsers: stats.employees.length,
    managers: stats.employees.filter((u) => u.role === "PM").length,
    pms: stats.employees.filter((u) => u.role === "PM").length,
    developers: stats.employees.filter((u) => u.role === "DEVELOPER").length,
    qaEngineers: stats.employees.filter((u) => u.role === "QA").length,
    businessUsers: stats.employees.filter((u) => u.role === "BUSINESS_USER")
      .length,
    admins: stats.employees.filter((u) => u.role === "ADMIN").length,
    totalTasks: stats.tasks.length,
    doneTasks: stats.tasks.filter((t) => t.status === "DONE").length,
    progressTasks: stats.tasks.filter((t) => t.status === "IN_PROGRESS").length,
    todoTasks: stats.tasks.filter((t) => t.status === "TODO").length,
    overdueTasks: stats.tasks.filter(
      (t) => new Date(t.dueDate) < today && t.status !== "DONE",
    ).length,
    completionRate:
      stats.tasks.length > 0
        ? Math.round(
            (stats.tasks.filter((t) => t.status === "DONE").length /
              stats.tasks.length) *
              100,
          )
        : 0,
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", Ic: Icon.Dashboard },
    { id: "projects", label: "Projects", Ic: Icon.Projects },
    { id: "tasks", label: "Tasks", Ic: Icon.Tasks },
    { id: "bugs", label: "Bug Reports", Ic: Icon.Bug },
    { id: "sprints", label: "Sprints", Ic: Icon.Sprints },
    { id: "notifications", label: "Notifications", Ic: Icon.Activity },
    { id: "employees", label: "Employees", Ic: Icon.Employees },
    { id: "settings", label: "Settings", Ic: Icon.Settings },
  ];

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="flex min-h-screen bg-slate-50"
    >
      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-slate-900 border-r border-slate-800 flex flex-col z-50 transition-all duration-300 ${
          sidebarOpen ? "w-56" : "w-16"
        }`}
      >
        {/* Logo */}
        <div className="h-16 px-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
              <div className="w-4 h-4 rounded-md bg-slate-900" />
            </div>

            {sidebarOpen && (
              <div>
                <p className="text-white text-sm font-bold leading-none">
                  {/* WorkSpace */}
                  Admin Portal
                </p>
                {/* <p className="text-slate-400 text-[10px] mt-1">
            Admin Portal
          </p> */}
              </div>
            )}
          </div>

          {/* Toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
          >
            ☰
          </button>
        </div>

        {/* User */}
        <div className="px-3 py-3 border-b border-slate-800">
          <div
            className={`flex items-center ${
              sidebarOpen ? "gap-3" : "justify-center"
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-red-600 flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>

            {sidebarOpen && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-white text-xs font-semibold truncate">
                    {user?.name}
                  </p>

                  <span className="px-1.5 py-0.5 rounded-md bg-red-500/20 text-red-300 text-[10px] font-semibold">
                    Admin
                  </span>
                </div>

                <p className="text-slate-400 text-[10px] truncate mt-0.5">
                  {user?.email}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map(({ id, label, Ic }) => {
            const active = activeTab === id;

            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full rounded-xl transition-all duration-200 ${
                  sidebarOpen
                    ? "flex items-center gap-3 px-3 py-2.5 justify-start"
                    : "flex items-center justify-center py-3"
                } ${
                  active
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <Ic />

                {sidebarOpen && (
                  <span className="text-xs font-medium">{label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className={`w-full rounded-xl text-slate-400 hover:text-white hover:bg-red-500/10 transition-all ${
              sidebarOpen
                ? "flex items-center gap-3 px-3 py-2.5"
                : "flex items-center justify-center py-3"
            }`}
          >
            <Icon.Logout />

            {sidebarOpen && (
              <span className="text-xs font-medium">Sign Out</span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <div
        className={`flex-1 min-h-screen flex flex-col bg-slate-50 transition-all duration-300 ease-in-out ${
          sidebarOpen ? "ml-56" : "ml-16"
        }`}
      >
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h1 className="text-base font-bold text-slate-800">
              {activeTab === "dashboard" && "System Overview"}
              {activeTab === "projects" && "Projects"}
              {activeTab === "tasks" && "All Tasks"}
              {activeTab === "bugs" && "Bug Reports"}
              {activeTab === "sprints" && "Sprints"}
              {activeTab === "notifications" && "Notifications"}
              {activeTab === "employees" && "Employees"}
              {activeTab === "settings" && "Settings"}
            </h1>

            <p className="text-[11px] text-slate-400 mt-0.5">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <div className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
              <Icon.Shield />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-red-600 font-semibold">Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {/* ── DASHBOARD ──────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <div className="space-y-5 max-w-5xl">
              {/* Top metrics */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Projects",
                    value: m.totalProjects,
                    sub: `${m.activeProjects} active`,
                    dark: true,
                    Ic: Icon.Projects,
                  },
                  {
                    label: "Total Users",
                    value: m.totalUsers,
                    sub: `${m.employees} employees`,
                    dark: false,
                    Ic: Icon.Employees,
                  },
                  {
                    label: "Total Tasks",
                    value: m.totalTasks,
                    sub: `${m.doneTasks} completed`,
                    dark: false,
                    Ic: Icon.Activity,
                  },
                  {
                    label: "System Status",
                    value: "OK",
                    sub: "All systems operational",
                    dark: false,
                    Ic: Icon.Check,
                    ok: true,
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-4 border shadow-sm ${card.dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-wide ${card.dark ? "text-slate-400" : "text-slate-500"}`}
                      >
                        {card.label}
                      </p>
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center ${
                          card.dark
                            ? "bg-slate-700 text-slate-300"
                            : card.ok
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <card.Ic />
                      </div>
                    </div>
                    <p
                      className={`text-3xl font-bold ${card.dark ? "text-white" : card.ok ? "text-emerald-600" : "text-slate-800"}`}
                    >
                      {card.value}
                    </p>
                    <p
                      className={`text-[11px] mt-1 ${card.dark ? "text-slate-400" : card.ok ? "text-emerald-500" : "text-slate-400"}`}
                    >
                      {card.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-3 gap-4">
                {/* Task completion donut */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Task Completion
                  </p>
                  <div className="flex items-center gap-4">
                    <DonutChart
                      value={m.doneTasks}
                      total={m.totalTasks}
                      label="tasks done"
                    />
                    <div className="space-y-2 flex-1">
                      {[
                        { label: "Done", val: m.doneTasks, color: "#0f172a" },
                        {
                          label: "Active",
                          val: m.progressTasks,
                          color: "#3b82f6",
                        },
                        { label: "Todo", val: m.todoTasks, color: "#cbd5e1" },
                        {
                          label: "Overdue",
                          val: m.overdueTasks,
                          color: "#ef4444",
                        },
                      ].map((d, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5 text-[11px]"
                        >
                          <div
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: d.color }}
                          />
                          <span className="text-slate-500">{d.label}</span>
                          <span className="ml-auto font-bold text-slate-700">
                            {d.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Project status */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Projects by Status
                  </p>
                  <div className="space-y-3">
                    <HBar
                      label="Active"
                      count={
                        stats.projects.filter((p) => p.status === "Active")
                          .length
                      }
                      total={m.totalProjects}
                      color="#059669"
                    />
                    <HBar
                      label="Planning"
                      count={
                        stats.projects.filter((p) => p.status === "Planning")
                          .length
                      }
                      total={m.totalProjects}
                      color="#7c3aed"
                    />
                    <HBar
                      label="Completed"
                      count={
                        stats.projects.filter((p) => p.status === "Completed")
                          .length
                      }
                      total={m.totalProjects}
                      color="#94a3b8"
                    />
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Completion rate</span>
                      <span className="font-bold text-slate-700">
                        {m.completionRate}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5">
                      <div
                        className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                        style={{ width: `${m.completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* User roles */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    User Roles
                  </p>
                  <div className="space-y-3">
                    <HBar
                      label="Employees"
                      count={m.employees}
                      total={m.totalUsers}
                      color="#3b82f6"
                    />
                    <HBar
                      label="Managers"
                      count={m.managers}
                      total={m.totalUsers}
                      color="#0f172a"
                    />
                    <HBar
                      label="Admin/HR"
                      count={m.admins}
                      total={m.totalUsers}
                      color="#f59e0b"
                    />
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Employees", val: m.employees },
                      { label: "Managers", val: m.managers },
                      { label: "Admin/HR", val: m.admins },
                    ].map((d, i) => (
                      <div key={i}>
                        <p className="text-base font-bold text-slate-800">
                          {d.val}
                        </p>
                        <p className="text-[10px] text-slate-400">{d.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent projects table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">
                    Recent Projects
                  </p>
                  <button
                    onClick={() => setActiveTab("projects")}
                    className="text-[11px] text-slate-400 hover:text-slate-700 transition"
                  >
                    View all →
                  </button>
                </div>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : stats.projects.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No projects yet
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {stats.projects.slice(0, 5).map((p) => (
                      <div
                        key={p._id}
                        className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                p.status === "Active"
                                  ? "#059669"
                                  : p.status === "Planning"
                                    ? "#7c3aed"
                                    : "#94a3b8",
                            }}
                          />
                          <p className="text-xs font-medium text-slate-700">
                            {p.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span
                            className={`font-semibold ${p.priority === "High" ? "text-red-600" : p.priority === "Medium" ? "text-amber-600" : "text-green-600"}`}
                          >
                            {p.priority}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold border ${
                              p.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : p.status === "Planning"
                                  ? "bg-violet-50 text-violet-700 border-violet-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* System health strip */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  {
                    label: "API Status",
                    status: "Operational",
                    color: "#059669",
                  },
                  { label: "Database", status: "Connected", color: "#059669" },
                  {
                    label: "Auth Service",
                    status: "Running",
                    color: "#059669",
                  },
                ].map((s, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3 flex items-center justify-between"
                  >
                    <span className="text-xs text-slate-600 font-medium">
                      {s.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-1.5 h-1.5 rounded-full animate-pulse"
                        style={{ backgroundColor: s.color }}
                      />
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: s.color }}
                      >
                        {s.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Project */}

          {activeTab === "projects" && <ProjectsPage />}

{/* Sprint Page */}

          {activeTab === "sprints" && <SprintPage />}



          {/* Notification  */}
        {activeTab === "notifications" && (
  <div className="max-w-4xl space-y-5">
    {/* Header */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          Notifications
          <span className="px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-600">
            {notifications.length}
          </span>
        </h2>

        <p className="text-sm text-slate-500 mt-1">
          {unreadCount > 0
            ? `${unreadCount} unread updates`
            : "You're all caught up"}
        </p>
      </div>

      <button
        onClick={() =>
          fetchNotifications({
            unreadOnly: notificationFilter === "unread",
          })
        }
        disabled={notifLoading}
        className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 flex items-center gap-2"
      >
        <svg
          className={`w-4 h-4 ${notifLoading ? "animate-spin" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M4 4v5h5M20 20v-5h-5M5.5 9A7 7 0 0119 7m-.5 8A7 7 0 015 17"
          />
        </svg>
        Refresh
      </button>
    </div>

    {/* Filters */}
    <div className="flex flex-wrap gap-2">
      {["all", "unread", "read"].map((filter) => (
        <button
          key={filter}
          onClick={() => {
            setNotificationFilter(filter);
            fetchNotifications({
              unreadOnly: filter === "unread",
            });
          }}
          className={`px-4 h-10 rounded-xl text-sm font-semibold transition ${
            notificationFilter === filter
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          {filter === "all"
            ? "All"
            : filter === "unread"
              ? "Unread"
              : "Read"}
        </button>
      ))}
    </div>

    {/* Loading */}
    {notifLoading ? (
      <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading notifications...</p>
      </div>
    ) : notifications.length === 0 ? (
      /* Empty State */
      <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          🔔
        </div>
        <h3 className="text-lg font-bold text-slate-900">
          No Notifications
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          You're fully up to date.
        </p>
      </div>
    ) : (
      <>
        {/* Notification List */}
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification._id}
              className={`rounded-2xl border p-4 transition hover:shadow-sm ${
                !notification.isRead
                  ? "bg-blue-50 border-blue-200"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    !notification.isRead
                      ? "bg-blue-500 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  🔔
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">
                      {notification.title}
                    </h4>

                    {!notification.isRead && (
                      <button
                        onClick={() =>
                          markAsRead({
                            notificationId: notification._id,
                          })
                        }
                        className="text-xs px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        Read
                      </button>
                    )}
                  </div>

                  {notification.message && (
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                  )}

                  <p className="text-xs text-slate-400 mt-2">
                    {new Date(notification.createdAt).toLocaleString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }
                    )}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-slate-500">
            Showing {Math.min(20, notifications.length)} of{" "}
            {notifications.length}
          </p>

          <div className="flex flex-wrap gap-2">
            {unreadCount > 0 && (
              <button
                onClick={async () => {
                  await markAsRead({ all: true });
                  toast.success("All notifications marked as read");
                }}
                className="px-4 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm font-semibold hover:bg-emerald-100"
              >
                Mark All Read ({unreadCount})
              </button>
            )}

            <button
              onClick={async () => {
                if (
                  confirm(
                    "Clear all notifications? This cannot be undone."
                  )
                ) {
                  await clearAll();
                  toast.success("Notifications cleared");
                }
              }}
              className="px-4 h-10 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm font-semibold hover:bg-red-100"
            >
              Clear All
            </button>
          </div>
        </div>
      </>
    )}
  </div>
)}


          {/* Employees  */}
          {activeTab === "employees" && <EmployeesPage />}

          {/* ── TASKS TAB ───────────────────────────────────────────────── */}
          {activeTab === "tasks" && (
            <div className="max-w-6xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    All Tasks ({stats.tasks.length})
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    PM, employee, developer, QA - all tasks system-wide
                  </p>
                </div>
                <button
                  onClick={() => window.location.reload()}
                  className="flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
                >
                  <svg
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="23 4 23 10 17 10" />
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                  </svg>
                  Refresh
                </button>
              </div>

              {loading ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-slate-500">Loading tasks...</p>
                </div>
              ) : stats.tasks.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <svg
                    className="w-16 h-16 text-slate-300 mx-auto mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <p className="text-lg font-semibold text-slate-600 mb-1">
                    No tasks
                  </p>
                  <p className="text-sm text-slate-500">
                    No tasks in the system yet
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="px-6 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Task
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Project
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Priority
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Due
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.tasks.slice(0, 50).map((task) => {
                        const today = new Date();
                        const due = new Date(task.dueDate);
                        const isOverdue = due < today && task.status !== "DONE";
                        const projectName = task.projectId?.name || "N/A";
                        return (
                          <tr key={task._id} className="hover:bg-slate-50">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-2 h-2 rounded-full ${task.status === "DONE" ? "bg-emerald-500" : task.status === "IN_PROGRESS" ? "bg-blue-500" : "bg-slate-400"}`}
                                />
                                <div>
                                  <p className="font-medium text-sm text-slate-900">
                                    {task.title}
                                  </p>
                                  {task.assignees?.[0]?.name && (
                                    <p className="text-xs text-slate-500">
                                      {task.assignees[0].name}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className="px-2 py-1 bg-slate-100 text-xs rounded-full text-slate-700 font-medium">
                                {projectName}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <Badge
                                label={task.priority || "Medium"}
                                variant={
                                  task.priority?.toLowerCase() === "high"
                                    ? "high"
                                    : "default"
                                }
                              />
                            </td>
                            <td className="px-4 py-4 text-xs">
                              <div
                                className={`${isOverdue ? "text-red-600 font-medium" : "text-slate-900"}`}
                              >
                                {due.toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </div>
                              {isOverdue && (
                                <div className="text-red-500 text-[10px] mt-px font-medium">
                                  Overdue
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <select
                                value={task.status || "TODO"}
                                onChange={(e) => {
                                  const newStatus = e.target.value;
                                  setStats((prev) => ({
                                    ...prev,
                                    tasks: prev.tasks.map((t) =>
                                      t._id === task._id
                                        ? { ...t, status: newStatus }
                                        : t,
                                    ),
                                  }));
                                  API.put(`/tasks/${task._id}`, {
                                    status: newStatus,
                                  }).catch(console.error);
                                }}
                                className={`text-[11px] font-semibold px-2 py-1 rounded border cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-500 ${task.status === "DONE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : task.status === "IN_PROGRESS" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-slate-50 text-slate-600 border-slate-200"}`}
                              >
                                <option value="TODO">Todo</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="DONE">Done</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {stats.tasks.length > 50 && (
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-center text-sm text-slate-500">
                      Showing 50 of {stats.tasks.length} tasks •{" "}
                      <button className="font-semibold hover:underline">
                        View All
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── BUGS TAB ────────────────────────────────────────────────── */}
          {activeTab === "bugs" && (
            <div className="max-w-6xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    All Bug Reports ({stats.bugs.length})
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    All bugs from QA, developers, PMs - system-wide
                  </p>
                </div>
                <button
                  onClick={() => window.location.reload()}
                  className="flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
                >
                  <svg
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <polyline points="23 4 23 10 17 10" />
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                  </svg>
                  Refresh
                </button>
              </div>

              {loading ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-slate-500">Loading bugs...</p>
                </div>
              ) : stats.bugs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <svg
                    className="w-16 h-16 text-slate-300 mx-auto mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 2l1.88 1.88" />
                    <path d="M14.12 3.88L16 2" />
                    <path d="M9 7.13v-1a3 3 0 1 1 6 0v1" />
                    <circle cx="12" cy="14" r="3" />
                  </svg>
                  <p className="text-lg font-semibold text-slate-600 mb-1">
                    No bugs
                  </p>
                  <p className="text-sm text-slate-500">
                    No bug reports in the system yet
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="px-6 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Bug
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Reporter
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Severity
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Related Task
                        </th>
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.bugs.slice(0, 50).map((bug) => {
                        const severity = bug.severity || "MEDIUM";
                        const sevColor =
                          severity === "CRITICAL"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : severity === "HIGH"
                              ? "bg-orange-50 text-orange-700 border-orange-200"
                              : severity === "MEDIUM"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-green-50 text-green-700 border-green-200";
                        const statusColor =
                          bug.status === "OPEN"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : bug.status === "IN_PROGRESS"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : bug.status === "RESOLVED"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-50 text-slate-600 border-slate-200";
                        const taskTitle = bug.taskId?.title || "N/A";
                        const reporter = bug.reportedBy?.name || "Unknown";
                        return (
                          <tr key={bug._id} className="hover:bg-slate-50">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-2 h-2 rounded-full ${severity === "CRITICAL" ? "bg-red-500" : severity === "HIGH" ? "bg-orange-500" : severity === "MEDIUM" ? "bg-amber-400" : "bg-green-500"}`}
                                />
                                <p className="font-medium text-sm text-slate-900">
                                  {bug.title}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className="text-xs font-medium text-slate-700">
                                {reporter}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${sevColor}`}
                              >
                                {severity}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <span className="text-xs text-slate-500 truncate max-w-[150px] block">
                                {taskTitle}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <select
                                value={bug.status || "OPEN"}
                                onChange={(e) => {
                                  const newStatus = e.target.value;
                                  setStats((prev) => ({
                                    ...prev,
                                    bugs: prev.bugs.map((b) =>
                                      b._id === bug._id
                                        ? { ...b, status: newStatus }
                                        : b,
                                    ),
                                  }));
                                  API.put(`/bugs/${bug._id}`, {
                                    status: newStatus,
                                  }).catch(console.error);
                                }}
                                className={`text-[11px] font-semibold px-2 py-1 rounded border cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-500 ${statusColor}`}
                              >
                                <option value="OPEN">Open</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="RESOLVED">Resolved</option>
                                <option value="WONT_FIX">Won't Fix</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {stats.bugs.length > 50 && (
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-center text-sm text-slate-500">
                      Showing 50 of {stats.bugs.length} bugs •{" "}
                      <button className="font-semibold hover:underline">
                        View All
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── SETTINGS ───────────────────────────────────────────────── */}

{activeTab === "settings" && (
  <div className="max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-5">
    {/* Profile Card */}
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">
          Profile Information
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Your administrator account details
        </p>
      </div>

      <div className="p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-lg font-bold shadow-sm">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>

          <div>
            <p className="text-sm font-bold text-slate-900">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-semibold">
              ADMIN
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {[
            { label: "Full Name", value: user?.name },
            { label: "Email", value: user?.email },
            { label: "Role", value: "Administrator" },
            { label: "Status", value: "Active" },
          ].map((row, i) => (
            <div
              key={i}
              className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0"
            >
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {row.label}
              </span>
              <span className="text-xs font-medium text-slate-800">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Access Control */}
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">
          Admin Access Control
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Full permissions available for administrator
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          "Manage Users",
          "Approve Accounts",
          "Create Projects",
          "Edit Projects",
          "Delete Projects",
          "Manage Tasks",
          "Create Sprints",
          "Assign Employees",
          "View Reports",
          "System Notifications",
          "Role Management",
          "Global Settings",
        ].map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] font-bold">
              ✓
            </span>
            <span className="text-xs font-medium text-slate-700">
              {item}
            </span>
          </div>
        ))}
      </div>
    </div>

    {/* Preferences */}
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">
          System Preferences
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Manage your portal settings
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Theme", value: "Light Mode" },
          { label: "Notifications", value: "Email + Bell Alerts" },
          { label: "Language", value: "English" },
        ].map((row, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 p-4 bg-slate-50"
          >
            <p className="text-[11px] text-slate-500 uppercase font-semibold">
              {row.label}
            </p>
            <p className="text-sm font-bold text-slate-800 mt-1">
              {row.value}
            </p>
          </div>
        ))}
      </div>
    </div>

    {/* Danger Zone */}
    <div className="lg:col-span-2 bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <p className="text-sm font-bold text-red-700">Danger Zone</p>
        <p className="text-xs text-red-500 mt-1">
          Securely sign out from admin portal.
        </p>
      </div>

      <button
        onClick={handleLogout}
        className="flex items-center justify-center gap-2 bg-red-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 transition"
      >
        <Icon.Logout />
        Sign Out
      </button>
    </div>
  </div>
)}
        </main>
      </div>
    </div>
  );
}
