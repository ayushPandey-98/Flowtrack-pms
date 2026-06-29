import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API, DATA_MUTATED_EVENT } from "../services/api";

import { useAuth } from "../context/AuthContext";
import { NotificationProvider } from "../context/NotificationContext";
import NotificationBell from "../components/NotificationBell";
import ProjectsPage from "./ProjectPage";
import EmployeesPage from "./EmployeePage";
import SprintPage from "./SprintPage";
import TasksPage from "./TaskPage";

import { toast } from "sonner";
import { useNotifications } from "../context/NotificationContext.jsx";
import RoleSettingsView from "../components/RoleAccess/RoleSettingsView";
import { adminNotificationAPI } from "../services/adminNotificationApi.js";
import AdminNotificationSearch from "../components/AdminNotificationSearch.jsx";

import { ROLE_SETTINGS_CONFIG } from "../data/roleSettingsConfig";
import Icons from "../components/Icons";
import ReportsPage from "./ReportsPage";
import BugReportPage from "./BugReportPage";
import KeepAliveTab from "../components/KeepAliveTab";
import RoleGuideFaq from "./RoleGuideFaq";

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
import RoleGuideFaqTabs from "./RoleGuideFaqTabs.jsx";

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
  // NOTE: notificationFilter is used by the normal (non-admin) notification flow.
  // Admin notifications use adminStatusFilter.
  const [notificationFilter] = useState("all");


  // Admin notifications (all employees) state
  const [adminNotifications, setAdminNotifications] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminPagination, setAdminPagination] = useState({
    page: 1,
    // keep existing backend pagination but default to a large limit for “show all” UX
    limit: 1000,
    total: 0,
    totalPages: 0,
  });

  const [adminEmployeeId, setAdminEmployeeId] = useState("");
  const [adminProjectId, setAdminProjectId] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all"); // all|unread|read
  const [adminQuery, setAdminQuery] = useState("");

  // Fetch admin notifications:
  // - when filters/search change -> reset list (replace)
  // - when clicking Load more -> append manually (no reset fetch triggered)
  const fetchAdminNotificationsPage = async ({ page, limit, append = false }) => {
    const res = await adminNotificationAPI.getAdminNotifications({
      page,
      limit,
      employeeId: adminEmployeeId || undefined,
      projectId: adminProjectId || undefined,
      unreadOnly: adminStatusFilter === "unread",
      readOnly: adminStatusFilter === "read",
      q: adminQuery || undefined,
    });

    const data =
      res?.data?.data || res?.data?.notifications || res?.data || [];

    const pagination = res?.data?.pagination;

    setAdminNotifications((prev) =>
      append ? [...prev, ...(Array.isArray(data) ? data : [])] : Array.isArray(data) ? data : [],
    );

    if (pagination) {
      setAdminPagination((p) => ({
        ...p,
        total: pagination.total ?? p.total,
        totalPages: pagination.totalPages ?? p.totalPages,
        page: pagination.page ?? page,
        limit: pagination.limit ?? limit,
      }));
    } else {
      setAdminPagination((p) => ({
        ...p,
        page,
        limit,
      }));
    }
  };

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        setAdminLoading(true);
        setAdminPagination({
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        });

        const res = await adminNotificationAPI.getAdminNotifications({
          page: 1,
          limit: 20,
          employeeId: adminEmployeeId || undefined,
          projectId: adminProjectId || undefined,
          unreadOnly: adminStatusFilter === "unread",
          readOnly: adminStatusFilter === "read",
          q: adminQuery || undefined,
        });

        const data =
          res?.data?.data || res?.data?.notifications || res?.data || [];

        const pagination = res?.data?.pagination;
        if (!cancelled) {
          setAdminNotifications(Array.isArray(data) ? data : []);
          setAdminPagination((p) => ({
            ...p,
            total: pagination?.total ?? 0,
            totalPages: pagination?.totalPages ?? 0,
            page: pagination?.page ?? 1,
            limit: pagination?.limit ?? 20,
          }));
        }
      } catch (e) {
        console.error("Failed to fetch admin notifications", e);
        if (!cancelled) {
          setAdminNotifications([]);
          setAdminPagination({ page: 1, limit: 20, total: 0, totalPages: 0 });
        }
      } finally {
        if (!cancelled) setAdminLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [adminEmployeeId, adminProjectId, adminStatusFilter, adminQuery]);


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

  const fetchStats = async () => {
    try {
      setLoading(true);

      const [projectRes, employeeRes, summaryRes, bugRes] = await Promise.all([
        API.get("/projects").catch(() => ({ data: [] })),
        API.get("/users").catch(() => ({ data: { data: [] } })),
        API.get("/tasks/summary").catch(() => ({ data: {} })),
        API.get("/bugs").catch(() => ({ data: [] })),
      ]);

      const projects = projectRes.data?.data || projectRes.data || [];
      const employees = employeeRes.data?.data ?? employeeRes.data ?? [];
      const taskSummary = summaryRes.data?.data || summaryRes.data || {};
      const bugs = bugRes.data?.data || bugRes.data || [];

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
  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const handleDataMutation = () => fetchStats();

    window.addEventListener(DATA_MUTATED_EVENT, handleDataMutation);
    return () =>
      window.removeEventListener(DATA_MUTATED_EVENT, handleDataMutation);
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
    { id: "guideFaq", label: "Guide & FAQ", icon: Icons.Help },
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
                <span className="shrink-0 text-slate-300 group-hover:text-white">
                  <item.icon />
                </span>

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
              {activeTab === "guideFaq" && "Guide & FAQ"}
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
                        label: "Admins",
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
                      { label: "Admin", val: m.admins },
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
          <KeepAliveTab active={activeTab === "projects"}>
            <ProjectsPage />
          </KeepAliveTab>
          {/* Sprint Page */}
          <KeepAliveTab active={activeTab === "sprints"}>
            <SprintPage />
          </KeepAliveTab>
          {/* Notification Tab Page (Admin: all notifications) */}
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
                {(() => {
                  const list = Array.isArray(adminNotifications)
                    ? adminNotifications
                    : [];
                  const total = list.length;
                  const unread = list.filter((n) => !n.isRead).length;
                  const read = total - unread;

                  const today = list.filter((n) => {
                    const d = new Date(n.createdAt);
                    const t = new Date();
                    return d.toDateString() === t.toDateString();
                  }).length;

                  return [
                    {
                      label: "Total",
                      value: total,
                      text: "text-white",
                      sub: "text-slate-300",
                      bg: "bg-slate-900 border-slate-800",
                    },
                    {
                      label: "Unread",
                      value: unread,
                      text: "text-red-600",
                      sub: "text-slate-500",
                      bg: "bg-white border-slate-200",
                    },
                    {
                      label: "Read",
                      value: read,
                      text: "text-emerald-600",
                      sub: "text-slate-500",
                      bg: "bg-white border-slate-200",
                    },
                    {
                      label: "Today",
                      value: today,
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
                  ));
                })()}
              </div>

              {/* Admin search + filters */}
              <AdminNotificationSearch
                employees={stats.employees || []}
                projects={stats.projects || []}
                employeeId={adminEmployeeId}
                onEmployeeId={(val) => {
                  setAdminEmployeeId(val || "");
                  setAdminPagination((p) => ({ ...p, page: 1 }));
                }}
                projectId={adminProjectId}
                onProjectId={(val) => {
                  setAdminProjectId(val || "");
                  setAdminPagination((p) => ({ ...p, page: 1 }));
                }}
                statusFilter={adminStatusFilter}
                onStatusFilter={(val) => {
                  setAdminStatusFilter(val);
                  setAdminPagination((p) => ({ ...p, page: 1 }));
                }}
                query={adminQuery}
                onQuery={(val) => {
                  setAdminQuery(val);
                  setAdminPagination((p) => ({ ...p, page: 1 }));
                }}
                onClear={() => {
                  setAdminEmployeeId("");
                  setAdminProjectId("");
                  setAdminStatusFilter("all");
                  setAdminQuery("");
                  setAdminPagination((p) => ({ ...p, page: 1 }));
                }}
              />

              {/* ── Loading ───────────────────────────────────────────────────── */}
              {adminLoading && (
                <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
                  <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs text-slate-400">
                    Loading notifications…
                  </p>
                </div>
              )}

              {/* ── Empty state ───────────────────────────────────────────────── */}
              {!adminLoading && adminNotifications.length === 0 && (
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
                    No notifications found
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Try changing filters/search.
                  </p>
                </div>
              )}

              {/* ── Notification list ─────────────────────────────────────────── */}
              {!adminLoading && adminNotifications.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-50">
                    {adminNotifications.map((notification) => {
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
                  <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                      <p className="text-[11px] text-slate-400">
                        Showing {adminNotifications.length} items
                      </p>

                      {/* Load more */}
                      {adminPagination.totalPages > adminPagination.page && (
                        <button
                          onClick={async () => {
                            const nextPage = adminPagination.page + 1;
                            try {
                              setAdminLoading(true);
                              await fetchAdminNotificationsPage({
                                page: nextPage,
                                limit: 20,
                                append: true,
                              });
                            } finally {
                              setAdminLoading(false);
                            }
                          }}
                          disabled={adminLoading}
                          className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition disabled:opacity-50"
                        >
                          {adminLoading ? "Loading..." : "Load more"}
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
          <KeepAliveTab active={activeTab === "employees"}>
            <EmployeesPage />
          </KeepAliveTab>

          {/* Reports */}
          <KeepAliveTab active={activeTab === "reports"}>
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
          </KeepAliveTab>

          {/* ── TASKS TAB ───────────────────────────────────────────────── */}
          {/* {activeTab === "tasks" && <TasksPage />} */}
          <KeepAliveTab active={activeTab === "tasks"}>
            <TasksPage onTaskUpdated={fetchStats} />
          </KeepAliveTab>

          {/* ── BUGS TAB (uses shared page) ───────────────────────────── */}
          <KeepAliveTab active={activeTab === "bugs"}>
            <BugReportPage />
          </KeepAliveTab>

          {/* Guide & FAQ */}
          {activeTab === "guideFaq" && (
            <div className="w-full">
              <RoleGuideFaq />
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
