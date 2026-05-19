import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API, deleteBug } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { NotificationProvider } from "../context/NotificationContext";
import NotificationBell from "../components/NotificationBell";
import ProjectsPage from "./ProjectPage";
import EmployeesPage from "./EmployeePage";
import SprintPage from "./SprintPage";
import TasksPage from "./TaskPage";
import { BugDetailModal } from "../components/BugComponents";
import { toast } from "sonner";
import { useNotifications } from "../context/NotificationContext.jsx";
import RoleSettingsView from "../components/RoleAccess/RoleSettingsView";
import { ROLE_SETTINGS_CONFIG } from "../data/roleSettingsConfig";
import Icons from "../components/Icons";
import ReportsPage from "./ReportsPage";
import {
  getActivityClass,
  getActivityLabel,
  getActorName,
  getEntityLabel,
  getEntityName,
  getNotificationMessage,
  getNotificationSummary,
  getProjectName,
} from "../utils/notificationDisplay.js";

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

// ─────────────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({
    projects: [],
    employees: [],
    tasks: [],
    taskSummary: {},
    bugs: [],
  });

  const [loading, setLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(true);
  metricsLoading; // keep state for UI loader (eslint)

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationFilter, setNotificationFilter] = useState("all");

  // Bug report search/filter (Bug Reports tab)
  const [bugSearch, setBugSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Bug detail modal state
  const [selectedBug, setSelectedBug] = useState(null);
  const [showBugModal, setShowBugModal] = useState(false);

  const handleViewBug = (bug) => {
    setSelectedBug(bug);
    setShowBugModal(true);
  };

  const handleCloseBugModal = () => {
    setShowBugModal(false);
    setSelectedBug(null);
  };

  const handleDeleteBug = async (bugId) => {
    try {
      await deleteBug(bugId);
      setStats((prev) => ({
        ...prev,
        bugs: prev.bugs.filter((b) => b._id !== bugId),
      }));
      toast.success("Bug deleted successfully");
      setShowBugModal(false);
      setSelectedBug(null);
    } catch (error) {
      console.error("Delete bug error:", error);
      toast.error("Failed to delete bug");
    }
  };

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
        const [projectRes, employeeRes, summaryRes, bugRes] = await Promise.all(
          [
            API.get("/projects").catch(() => ({ data: [] })),
            API.get("/users").catch(() => ({ data: [] })),
            // Keep dashboard payload light: do NOT load /tasks list here.
            // Summary is enough for counts.
            API.get("/tasks/summary").catch(() => ({ data: {} })),
            API.get("/bugs").catch(() => ({ data: [] })),
          ],
        );

        const projects = projectRes.data?.data || projectRes.data || [];
        const employees = employeeRes.data?.data || employeeRes.data || [];
        const taskSummary = summaryRes.data?.data || summaryRes.data || {};
        const bugs = bugRes.data?.data || bugRes.data || [];

        // taskRes removed -> tasks will be filled later by TasksPage when opened.
        setStats({
          projects: Array.isArray(projects) ? projects : [],
          employees: Array.isArray(employees) ? employees : [],
          tasks: [],
          taskSummary,
          bugs: Array.isArray(bugs) ? bugs : [],
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
        setMetricsLoading(false);
      }
    };
    // metricsLoading will be turned off in finally above
    fetchStats();
  }, []);

  const handleLogout = () => {
    toast.custom(
      (t) => (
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
      ),
      {
        position: "bottom-left",
        duration: 5000,
      },
    );
  };

  // Derived metrics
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
    totalTasks: stats.taskSummary.total || 0,
    doneTasks: stats.taskSummary.done || 0,
    progressTasks: stats.taskSummary.progress || 0,
    todoTasks: stats.taskSummary.todo || 0,
    overdueTasks: stats.taskSummary.overdue || 0,

    completionRate:
      (stats.taskSummary.total || 0) > 0
        ? Math.round(
            ((stats.taskSummary.done || 0) / stats.taskSummary.total) * 100,
          )
        : 0,
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: Icons.Dashboard },
    { id: "projects", label: "Projects", icon: Icons.Projects },
    { id: "tasks", label: "Tasks", icon: Icons.Tasks },

    { id: "sprints", label: "Sprints", icon: Icons.Sprints },
    { id: "bugs", label: "Bug Reports", icon: Icons.Bug },
    { id: "notifications", label: "Notifications", icon: Icons.Activity },

    { id: "reports", label: "Reports", icon: Icons.Reports },
    { id: "employees", label: "Users", icon: Icons.Employees },
    { id: "settings", label: "Settings", icon: Icons.Settings },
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
          {navItems.map((item) => {
            const { id, label } = item;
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
                {item.icon()}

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
            <Icons.Logout />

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
              {activeTab === "reports" && "Reports"}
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
              <Icons.Shield />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-red-600 font-semibold">Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {/* ── DASHBOARD ──────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <div className="space-y-4 w-full">
              {/* Top metrics */}
              <div className="grid grid-cols-4 gap-3">
                {[
                  {
                    label: "Total Projects",
                    value: m.totalProjects,
                    sub: `${m.activeProjects} active`,
                    dark: true,
                    Ic: Icons.Projects,
                    iconCls: "bg-white/10 text-white/60",
                  },
                  {
                    label: "Total Users",
                    value: m.totalUsers,
                    sub: `${m.totalUsers} employees`,
                    dark: false,
                    Ic: Icons.Employees,
                    iconCls: "bg-blue-50 text-blue-500",
                  },
                  {
                    label: "Total Tasks",
                    value: m.totalTasks,
                    sub: `${m.doneTasks} completed`,
                    dark: false,
                    Ic: Icons.Activity,
                    iconCls: "bg-emerald-50 text-emerald-500",
                  },
                  {
                    label: "Bug Count",
                    value: stats.bugs.length,
                    sub: `${stats.bugs.length} total bugs`,
                    dark: false,
                    Ic: Icons.Bug,
                    iconCls: "bg-red-50 text-red-500",
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-4 border shadow-sm transition-shadow hover:shadow-md ${
                      card.dark
                        ? "bg-slate-900 border-slate-800"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <p
                        className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                          card.dark ? "text-slate-400" : "text-slate-400"
                        }`}
                      >
                        {card.label}
                      </p>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.iconCls}`}
                      >
                        <card.Ic />
                      </div>
                    </div>
                    <p
                      className={`text-[28px] font-bold leading-none mb-1.5 ${
                        card.dark ? "text-white" : "text-slate-800"
                      }`}
                    >
                      {card.value}
                    </p>
                    <p
                      className={`text-[11px] ${
                        card.dark ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      {card.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-3 gap-3">
                {/* Task completion donut */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-[12px] font-bold text-slate-700 mb-3">
                    Task Completion
                  </p>
                  <div className="flex items-center gap-4">
                    <DonutChart
                      value={m.doneTasks}
                      total={m.totalTasks}
                      label="tasks done"
                    />
                    <div className="flex-1 space-y-2">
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
                          className="flex items-center gap-2 text-[11px]"
                        >
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: d.color }}
                          />
                          <span className="text-slate-400 flex-1">
                            {d.label}
                          </span>
                          <span className="font-bold text-slate-700">
                            {d.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Projects by status */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-[12px] font-bold text-slate-700 mb-3">
                    Projects by Status
                  </p>
                  <div className="space-y-3">
                    {[
                      {
                        label: "Active",
                        count: stats.projects.filter(
                          (p) => p.status === "Active",
                        ).length,
                        color: "#10b981",
                      },
                      {
                        label: "Planning",
                        count: stats.projects.filter(
                          (p) => p.status === "Planning",
                        ).length,
                        color: "#7c3aed",
                      },
                      {
                        label: "Completed",
                        count: stats.projects.filter(
                          (p) => p.status === "Completed",
                        ).length,
                        color: "#94a3b8",
                      },
                    ].map((bar, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[11.5px] text-slate-500 font-medium">
                            {bar.label}
                          </span>
                          <span className="text-[11.5px] font-bold text-slate-700">
                            {bar.count}
                          </span>
                        </div>
                        <div className="h-[5px] bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: m.totalProjects
                                ? `${(bar.count / m.totalProjects) * 100}%`
                                : "0%",
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] text-slate-400">
                        Completion rate
                      </span>
                      <span className="text-[11px] font-bold text-slate-700">
                        {m.completionRate}%
                      </span>
                    </div>
                    <div className="h-[5px] bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-slate-900 transition-all duration-700"
                        style={{ width: `${m.completionRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Bugs by status */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-[12px] font-bold text-slate-700 mb-3">
                    Bugs by Status
                  </p>
                  <div className="space-y-3">
                    {[
                      {
                        label: "Open",
                        count: (stats.bugs || []).filter(
                          (b) => b.status === "OPEN",
                        ).length,
                        color: "#ef4444",
                      },
                      {
                        label: "In Progress",
                        count: (stats.bugs || []).filter(
                          (b) => b.status === "IN_PROGRESS",
                        ).length,
                        color: "#3b82f6",
                      },
                      {
                        label: "Resolved",
                        count: (stats.bugs || []).filter(
                          (b) => b.status === "RESOLVED",
                        ).length,
                        color: "#10b981",
                      },
                      {
                        label: "Won't Fix",
                        count: (stats.bugs || []).filter(
                          (b) => b.status === "WONT_FIX",
                        ).length,
                        color: "#94a3b8",
                      },
                    ].map((bar, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[11.5px] text-slate-500 font-medium">
                            {bar.label}
                          </span>
                          <span className="text-[11.5px] font-bold text-slate-700">
                            {bar.count}
                          </span>
                        </div>
                        <div className="h-[5px] bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: (stats.bugs || []).length
                                ? `${(bar.count / (stats.bugs || []).length) * 100}%`
                                : "0%",
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* User Roles + Quick Links */}
              <div className="grid grid-cols-2 gap-3">
                {/* User roles */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-[12px] font-bold text-slate-700 mb-3">
                    User Roles
                  </p>
                  <div className="space-y-3">
                    {[
                      {
                        label: "Employees",
                        count: m.totalUsers,
                        color: "#3b82f6",
                      },
                      {
                        label: "Managers",
                        count: m.managers,
                        color: "#0f172a",
                      },
                      {
                        label: "Admin / HR",
                        count: m.admins,
                        color: "#f59e0b",
                      },
                    ].map((bar, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[11.5px] text-slate-500 font-medium">
                            {bar.label}
                          </span>
                          <span className="text-[11.5px] font-bold text-slate-700">
                            {bar.count}
                          </span>
                        </div>
                        <div className="h-[5px] bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: m.totalUsers
                                ? `${(bar.count / m.totalUsers) * 100}%`
                                : "0%",
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 text-center">
                    {[
                      { label: "Employees", val: m.totalUsers },
                      { label: "Managers", val: m.managers },
                      { label: "Admin/HR", val: m.admins },
                    ].map((d, i) => (
                      <div key={i}>
                        <p className="text-[15px] font-bold text-slate-800">
                          {d.val}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {d.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Links */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-[12px] font-bold text-slate-700 mb-3">
                    Quick Links
                  </p>
                  <div className="space-y-2">
                    {[
                      { label: "Go to Projects", tab: "projects" },
                      { label: "Go to Bug Reports", tab: "bugs" },
                      { label: "Manage Users", tab: "employees" },
                      { label: "View Reports", tab: "reports" },
                    ].map((link, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveTab(link.tab)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-all group"
                      >
                        <span>{link.label}</span>
                        <span className="text-slate-300 group-hover:text-indigo-400 transition-colors">
                          →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Projects */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-[12px] font-bold text-slate-700">
                    Recent Projects
                  </p>
                  <button
                    onClick={() => setActiveTab("projects")}
                    className="text-[11px] text-slate-400 hover:text-indigo-500 transition-colors"
                  >
                    View all →
                  </button>
                </div>

                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : stats.projects.length === 0 ? (
                  <div className="py-8 text-center text-[12px] text-slate-400">
                    No projects yet
                  </div>
                ) : (
                  <div>
                    {stats.projects.slice(0, 5).map((p) => (
                      <div
                        key={p._id}
                        className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                p.status === "Active"
                                  ? "#10b981"
                                  : p.status === "Planning"
                                    ? "#7c3aed"
                                    : "#94a3b8",
                            }}
                          />
                          <span className="text-[12.5px] font-medium text-slate-700">
                            {p.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-bold ${
                              p.priority === "High"
                                ? "text-red-500"
                                : p.priority === "Medium"
                                  ? "text-amber-500"
                                  : "text-emerald-500"
                            }`}
                          >
                            {p.priority}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              p.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : p.status === "Planning"
                                  ? "bg-violet-50 text-violet-700 border-violet-200"
                                  : "bg-slate-100 text-slate-500 border-slate-200"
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
            </div>
          )}
          {/* Project */}
          {activeTab === "projects" && <ProjectsPage />}
          {/* Sprint Page */}
          {activeTab === "sprints" && <SprintPage />}
          {/* Notification Tab Page  */}
          {activeTab === "notifications" && (
            <div
              className="max-w-6xl space-y-4"
              style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
            >
              {/* ── Page header ───────────────────────────────────────────────── */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Notifications
                    </h2>
                    {unreadCount > 0 && (
                      <span className="text-[11px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full animate-pulse">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {unreadCount > 0
                      ? `${unreadCount} unread — stay on top of your updates`
                      : "You're all caught up — no new activity"}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={async () => {
                        await markAsRead({ all: true });
                        toast.success("All notifications marked as read");
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      {/* check-all icon */}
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
                        <path d="M18 6L7 17l-5-5" />
                        <path d="M22 10l-7 7-3-3" />
                      </svg>
                      Mark all read
                    </button>
                  )}
                  <button
                    onClick={() =>
                      fetchNotifications({
                        unreadOnly: notificationFilter === "unread",
                        readOnly: notificationFilter === "read",
                      })
                    }
                    disabled={notifLoading}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition disabled:opacity-50"
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        animation: notifLoading
                          ? "spin 0.8s linear infinite"
                          : undefined,
                      }}
                    >
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    Refresh
                  </button>
                </div>
              </div>

              {/* ── Summary strip ─────────────────────────────────────────────── */}
              <div className="flex flex-wrap items-center gap-3">
                {[
                  {
                    label: "Total",
                    value: notifications.length,
                    text: "text-white",
                    sub: "text-slate-300",
                    bg: "bg-slate-900 border-slate-800",
                  },
                  {
                    label: "Unread",
                    value: unreadCount,
                    text: "text-red-600",
                    sub: "text-slate-500",
                    bg: "bg-white border-slate-200",
                  },
                  {
                    label: "Read",
                    value: notifications.filter((n) => n.isRead).length,
                    text: "text-emerald-600",
                    sub: "text-slate-500",
                    bg: "bg-white border-slate-200",
                  },
                  {
                    label: "Today",
                    value: notifications.filter((n) => {
                      const d = new Date(n.createdAt);
                      const t = new Date();
                      return d.toDateString() === t.toDateString();
                    }).length,
                    text: "text-blue-600",
                    sub: "text-slate-500",
                    bg: "bg-white border-slate-200",
                  },
                ].map((s, i) => (
                  <div
                    key={i}
                    className={`min-w-[130px] flex-1 rounded-2xl border px-4 py-3 shadow-sm transition hover:shadow-md ${s.bg}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-[11px] font-medium ${s.sub}`}>
                          {s.label}
                        </p>

                        <h3 className={`text-2xl font-bold mt-1 ${s.text}`}>
                          {s.value}
                        </h3>
                      </div>

                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          s.label === "Total" ? "bg-white/10" : "bg-slate-100"
                        }`}
                      >
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${
                            s.label === "Unread"
                              ? "bg-red-500"
                              : s.label === "Read"
                                ? "bg-emerald-500"
                                : s.label === "Today"
                                  ? "bg-blue-500"
                                  : "bg-white"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Filter tabs ───────────────────────────────────────────────── */}
              <div className="inline-flex items-center bg-slate-100 rounded-xl p-1 gap-1 border border-slate-200">
                {[
                  { id: "all", label: "All" },
                  { id: "unread", label: "Unread" },
                  { id: "read", label: "Read" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setNotificationFilter(f.id);

                      fetchNotifications({
                        unreadOnly: f.id === "unread",
                        readOnly: f.id === "read",
                      });
                    }}
                    className={`relative px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200 whitespace-nowrap ${
                      notificationFilter === f.id
                        ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                    }`}
                  >
                    {f.label}

                    {notificationFilter === f.id && (
                      <span className="absolute inset-x-2 -bottom-[3px] h-[2px] bg-slate-900 rounded-full" />
                    )}
                  </button>
                ))}
              </div>
              {/* ── Loading ───────────────────────────────────────────────────── */}
              {notifLoading && (
                <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
                  <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs text-slate-400">
                    Loading notifications…
                  </p>
                </div>
              )}

              {/* ── Empty state ───────────────────────────────────────────────── */}
              {!notifLoading && notifications.length === 0 && (
                <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-300">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-slate-700">
                    No notifications
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    New activity will appear here
                  </p>
                </div>
              )}

              {/* ── Notification list ─────────────────────────────────────────── */}
              {!notifLoading && notifications.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  {/* Unread section label */}
                  {unreadCount > 0 && (
                    <div className="px-4 py-2.5 flex items-center justify-between bg-blue-50/70 border-b border-blue-100">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                        <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wide">
                          {unreadCount} Unread
                        </span>
                      </div>
                      <button
                        onClick={async () => {
                          await markAsRead({ all: true });
                          toast.success("All marked as read");
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 transition"
                      >
                        Mark all read →
                      </button>
                    </div>
                  )}

                  <div className="divide-y divide-slate-50">
                    {notifications.slice(0, 50).map((notification) => {
                      const actorName = getActorName(notification);
                      const entityLabel = getEntityLabel(notification);
                      const entityName = getEntityName(notification);
                      const projectName = getProjectName(notification);
                      const message = getNotificationMessage(notification);
                      const summary = getNotificationSummary(notification);
                      const isUnread = !notification.isRead;
                      const changes = notification.metadata?.changes;
                      const oldStatus = notification.metadata?.oldStatus;
                      const newStatus = notification.metadata?.newStatus;
                      const oldDueDate = notification.metadata?.oldDueDate;
                      const newDueDate = notification.metadata?.newDueDate;
                      const actorInitial =
                        actorName?.charAt(0)?.toUpperCase() || "S";

                      /* Icon color per type */
                      const typeStyle = notification.type?.startsWith("task")
                        ? { bg: "bg-blue-500", icon: "📋" }
                        : notification.type?.startsWith("project")
                          ? { bg: "bg-violet-500", icon: "📁" }
                          : notification.type?.startsWith("team")
                            ? { bg: "bg-emerald-500", icon: "👥" }
                            : { bg: "bg-slate-600", icon: "⚡" };

                      return (
                        <div
                          key={notification._id}
                          className={`group relative px-4 py-4 transition-colors hover:bg-slate-50 ${isUnread ? "bg-blue-50/30" : ""}`}
                        >
                          {/* Unread left bar */}
                          {isUnread && (
                            <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-blue-500 rounded-r-full" />
                          )}

                          <div className="flex items-start gap-3 pl-2">
                            {/* Type icon */}
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm shrink-0 ${isUnread ? typeStyle.bg : "bg-slate-200"}`}
                            >
                              {/* SVG icons per type */}
                              {notification.type?.startsWith("task") && (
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
                              )}
                              {notification.type?.startsWith("project") && (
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
                              )}
                              {notification.type?.startsWith("team") && (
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
                              )}
                              {!notification.type?.startsWith("task") &&
                                !notification.type?.startsWith("project") &&
                                !notification.type?.startsWith("team") && (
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
                                )}
                            </div>

                            <div className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[11px] font-bold text-slate-700 shrink-0">
                              {actorInitial}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              {/* Top row: badge + breadcrumb + time */}
                              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                {notification.activityType && (
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${getActivityClass(notification.activityType)}`}
                                  >
                                    {getActivityLabel(
                                      notification.activityType,
                                    )}
                                  </span>
                                )}
                                {(entityLabel || projectName) && (
                                  <span className="text-[11px] text-slate-400">
                                    {entityLabel}
                                    {projectName ? ` · ${projectName}` : ""}
                                  </span>
                                )}
                                <span className="ml-auto text-[10px] text-slate-400 flex items-center gap-1">
                                  <svg
                                    width="10"
                                    height="10"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                  </svg>
                                  {new Date(
                                    notification.createdAt,
                                  ).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>

                              {/* Title */}
                              <p
                                className={`text-sm font-semibold leading-snug mb-1 ${isUnread ? "text-slate-900" : "text-slate-700"}`}
                              >
                                {notification.title}
                              </p>

                              {/* Actor */}
                              {actorName && (
                                <p className="text-[11px] text-slate-400 mb-1.5">
                                  by{" "}
                                  <span className="font-semibold text-slate-600">
                                    {actorName}
                                  </span>
                                </p>
                              )}

                              {/* Message */}
                              {message && (
                                <p className="text-xs text-slate-500 leading-relaxed mb-2">
                                  {message}
                                </p>
                              )}

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
                                {entityName && (
                                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">
                                      Item
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-700 truncate">
                                      {entityName}
                                    </p>
                                  </div>
                                )}
                                {projectName && (
                                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">
                                      Project
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-700 truncate">
                                      {projectName}
                                    </p>
                                  </div>
                                )}
                                {changes && (
                                  <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">
                                      Changes
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-700 truncate">
                                      {changes}
                                    </p>
                                  </div>
                                )}
                              </div>

                              {(oldStatus ||
                                newStatus ||
                                oldDueDate ||
                                newDueDate) && (
                                <div className="flex flex-wrap gap-2 mb-2 text-[11px]">
                                  {oldStatus && newStatus && (
                                    <span className="rounded-full bg-purple-50 text-purple-700 px-2 py-1 font-semibold">
                                      {oldStatus} to {newStatus}
                                    </span>
                                  )}
                                  {newDueDate && (
                                    <span className="rounded-full bg-amber-50 text-amber-700 px-2 py-1 font-semibold">
                                      Due{" "}
                                      {new Date(
                                        newDueDate,
                                      ).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Summary */}
                              {summary && (
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                  {summary}
                                </p>
                              )}
                            </div>

                            {/* Mark read button */}
                            {isUnread && (
                              <button
                                onClick={() =>
                                  markAsRead({
                                    notificationId: notification._id,
                                  })
                                }
                                title="Mark as read"
                                className="shrink-0 opacity-0 group-hover:opacity-100 transition-all w-7 h-7 flex items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-50 border border-emerald-200"
                              >
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer inside the card */}
                  <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                    <p className="text-[11px] text-slate-400">
                      Showing {Math.min(50, notifications.length)} of{" "}
                      {notifications.length} notifications
                    </p>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          onClick={async () => {
                            if (confirm("Clear all unread notifications?")) {
                              await clearAll();
                              toast.success("Notifications cleared");
                            }
                          }}
                          className="flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:text-red-700 transition"
                        >
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                          </svg>
                          Clear {unreadCount} unread
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Spin keyframe */}
              <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
            </div>
          )}
          {/* Employees  */}
          {activeTab === "employees" && <EmployeesPage />}

          {/* Reports */}
          {activeTab === "reports" && (
            <ReportsPage
              metrics={{
                total: m.totalTasks,
                done: m.doneTasks,
                inProgress: m.progressTasks,
                todo: m.todoTasks,
                overdue: m.overdueTasks,
                rate: m.completionRate,
              }}
              projects={stats.projects}
              tasks={stats.tasks}
              bugs={stats.bugs}
            />
          )}

          {/* ── TASKS TAB ───────────────────────────────────────────────── */}
          {activeTab === "tasks" && <TasksPage />}
          {/* ── BUGS TAB ────────────────────────────────────────────────── */}

          {activeTab === "bugs" && (
            <div className="max-w-6xl space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    All Bug Reports ({stats.bugs.length})
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    All bugs from QA, developers, PMs - system-wide
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const rows = (stats.bugs || []).filter((b) => {
                        const title = (b?.title || "").toLowerCase();
                        const projectName = (
                          b?.taskId?.projectId?.name ||
                          b?.taskId?.projectId ||
                          ""
                        )
                          .toString()
                          .toLowerCase();
                        const matchesName =
                          !bugSearch || title.includes(bugSearch.toLowerCase());
                        const matchesProject =
                          !projectSearch ||
                          projectName.includes(projectSearch.toLowerCase());

                        const matchesSeverity =
                          filterSeverity === "ALL" ||
                          (b?.severity || "MEDIUM") === filterSeverity;
                        const matchesStatus =
                          filterStatus === "ALL" ||
                          (b?.status || "OPEN") === filterStatus;

                        return (
                          matchesName &&
                          matchesProject &&
                          matchesSeverity &&
                          matchesStatus
                        );
                      });

                      const escapeCSV = (val) => {
                        const s =
                          val === null || val === undefined ? "" : String(val);
                        const needsQuotes = /[",\n]/.test(s);
                        const escaped = s.replace(/"/g, '""');
                        return needsQuotes ? `"${escaped}"` : escaped;
                      };

                      const header = [
                        "Bug ID",
                        "Title",
                        "Reporter",
                        "Project",
                        "Severity",
                        "Status",
                        "Related Task",
                        "Created At",
                        "Description",
                      ];

                      const csv = [
                        header.map(escapeCSV).join(","),
                        ...rows.map((b) => {
                          const reporter = b?.reportedBy?.name || "Unknown";
                          const project =
                            b?.taskId?.projectId?.name ||
                            (typeof b?.taskId?.projectId === "string"
                              ? b?.taskId?.projectId
                              : "N/A");
                          const relatedTask = b?.taskId?.title || "N/A";
                          const createdAt = b?.createdAt
                            ? new Date(b.createdAt).toLocaleString()
                            : "";

                          return [
                            b?._id,
                            b?.title,
                            reporter,
                            project,
                            b?.severity,
                            b?.status,
                            relatedTask,
                            createdAt,
                            b?.description || "",
                          ]
                            .map(escapeCSV)
                            .join(",");
                        }),
                      ].join("\n");

                      const blob = new Blob([csv], {
                        type: "text/csv;charset=utf-8;",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `bug_reports_${new Date().toISOString().slice(0, 10)}.csv`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
                    title="Export filtered bug reports to CSV"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <path d="M12 13v7" />
                      <path d="m9 17 3 3 3-3" />
                    </svg>
                    Export bug report
                  </button>

                  <button
                    onClick={async () => {
                      try {
                        setLoading(true);
                        const bugRes = await API.get("/bugs").catch(() => ({
                          data: [],
                        }));
                        const next = bugRes?.data?.data || bugRes?.data || [];
                        setStats((prev) => ({ ...prev, bugs: next }));
                      } catch (e) {
                        console.error("Refresh bugs error:", e);
                        toast.error("Failed to refresh bug reports");
                      } finally {
                        setLoading(false);
                      }
                    }}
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
              </div>

              {/* Filters */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="relative flex-1 min-w-[220px]">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <input
                      value={bugSearch}
                      onChange={(e) => setBugSearch(e.target.value)}
                      placeholder="Search by bug title..."
                      className="w-full border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition"
                    />
                    {bugSearch && (
                      <button
                        onClick={() => setBugSearch("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                        title="Clear"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="relative flex-1 min-w-[220px]">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 12h18" />
                        <path d="M12 3v18" />
                      </svg>
                    </div>
                    <input
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Search by project name..."
                      className="w-full border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition"
                    />
                    {projectSearch && (
                      <button
                        onClick={() => setProjectSearch("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                        title="Clear"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={filterSeverity}
                      onChange={(e) => setFilterSeverity(e.target.value)}
                      className="border border-slate-200 bg-white px-2.5 py-2.5 rounded-lg text-sm text-slate-600 font-semibold focus:outline-none"
                    >
                      <option value="ALL">All severities</option>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="border border-slate-200 bg-white px-2.5 py-2.5 rounded-lg text-sm text-slate-600 font-semibold focus:outline-none"
                    >
                      <option value="ALL">All statuses</option>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="WONT_FIX">Won't Fix</option>
                    </select>

                    <button
                      onClick={() => {
                        setBugSearch("");
                        setProjectSearch("");
                        setFilterSeverity("ALL");
                        setFilterStatus("ALL");
                      }}
                      className="px-3 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
                      title="Clear filters"
                    >
                      Reset
                    </button>
                  </div>
                </div>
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
                        <th className="px-4 py-3 text-left font-bold text-slate-700 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(stats.bugs || [])
                        .filter((b) => {
                          const title = (b?.title || "").toLowerCase();
                          const projectName = (
                            b?.taskId?.projectId?.name ||
                            b?.taskId?.projectId ||
                            ""
                          )
                            .toString()
                            .toLowerCase();

                          const matchesName =
                            !bugSearch ||
                            title.includes(bugSearch.toLowerCase());
                          const matchesProject =
                            !projectSearch ||
                            projectName.includes(projectSearch.toLowerCase());
                          const matchesSeverity =
                            filterSeverity === "ALL" ||
                            (b?.severity || "MEDIUM") === filterSeverity;
                          const matchesStatus =
                            filterStatus === "ALL" ||
                            (b?.status || "OPEN") === filterStatus;

                          return (
                            matchesName &&
                            matchesProject &&
                            matchesSeverity &&
                            matchesStatus
                          );
                        })
                        .slice(0, 50)
                        .map((bug) => {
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
                                  <option value="IN_PROGRESS">
                                    In Progress
                                  </option>
                                  <option value="RESOLVED">Resolved</option>
                                  <option value="WONT_FIX">Won't Fix</option>
                                </select>
                              </td>
                              <td className="px-4 py-4">
                                <button
                                  onClick={() => handleViewBug(bug)}
                                  className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
                                >
                                  View Details
                                </button>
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

              {/* Bug Detail Modal */}
              <BugDetailModal
                bug={selectedBug}
                isOpen={showBugModal}
                onClose={handleCloseBugModal}
                onDelete={handleDeleteBug}
                canDelete={user?.role === "ADMIN"}
                canEdit={
                  user?.role === "ADMIN" ||
                  (user?.role === "QA" &&
                    // reportedBy can be object, string id, or missing
                    (typeof selectedBug?.reportedBy === "object"
                      ? selectedBug?.reportedBy?._id
                      : selectedBug?.reportedBy) &&
                    String(
                      typeof selectedBug?.reportedBy === "object"
                        ? selectedBug?.reportedBy?._id
                        : selectedBug?.reportedBy,
                    ) === String(user?._id))
                }
              />
            </div>
          )}
          {/* ── SETTINGS ───────────────────────────────────────────────── */}
          {activeTab === "settings" && (
            <div className="max-w-5xl space-y-5">
              <RoleSettingsView
                user={user}
                roleSettings={ROLE_SETTINGS_CONFIG["ADMIN"]}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
