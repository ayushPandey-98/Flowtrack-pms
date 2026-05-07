import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/NotificationBell";
import { API, deleteBug } from "../services/api";
import ProjectsPage from "./ProjectPage";
import TasksPage from "./TaskPage";
import SprintPage from "./SprintPage";

import { toast } from "sonner";
import {
  BugIcon,
  SEVERITY,
  STATUS_STYLES,
  StatusSelect,
  Field,
  inputCls,
  BugDetailModal,
} from "../components/BugComponents";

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
  X: () => (
    <svg
      width="16"
      height="16"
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
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Check: () => (
    <svg
      width="16"
      height="16"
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
  Alert: () => (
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
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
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
  Clock: () => (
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
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  TrendUp: () => (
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
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
};

// ── Donut Chart ───────────────────────────────────────────────────────────────
function DonutChart({ value, total, label }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = 34,
    cx = 42,
    cy = 42,
    circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="flex flex-col items-center">
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="9"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#0f172a"
          strokeWidth="9"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 42 42)"
          style={{ transition: "stroke-dashoffset 0.7s ease" }}
        />
        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>
      <p className="text-[11px] text-slate-500 mt-1">{label}</p>
    </div>
  );
}

// ── Horizontal Bar ────────────────────────────────────────────────────────────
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

// ── Vertical Bar Chart ────────────────────────────────────────────────────────
function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2.5 h-20 pt-2">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1">
          <span className="text-[10px] font-bold text-slate-600">
            {d.value}
          </span>
          <div
            className="w-full rounded-t"
            style={{
              height: `${Math.max((d.value / max) * 60, d.value > 0 ? 4 : 0)}px`,
              backgroundColor: d.color,
              transition: "height 0.5s ease",
            }}
          />
          <span className="text-[9px] text-slate-400 text-center leading-tight">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    completed: "bg-slate-100 text-slate-600 border border-slate-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    default: "bg-slate-50 text-slate-600 border border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${styles[variant] || styles.default}`}
    >
      {label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function ManagerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [bugLoading, setBugLoading] = useState(true);
  const [bugError, setBugError] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
      setBugs((prev) => prev.filter((b) => b._id !== bugId));
      toast.success("Bug deleted successfully");
      setShowBugModal(false);
      setSelectedBug(null);
    } catch (error) {
      console.error("Delete bug error:", error);
      toast.error("Failed to delete bug");
    }
  };

  useEffect(() => {
    window.history.replaceState(null, "", window.location.href);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        API.get("/tasks").catch(() => ({ data: { data: [] } })),
        API.get("/projects").catch(() => ({ data: [] })),
      ]);
      setTasks(tasksRes.data?.data || tasksRes.data || []);
      setProjects(projectsRes.data || []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBugs = async () => {
    try {
      setBugLoading(true);
      setBugError("");

      const res = await API.get("/bugs");

      const bugData =
        res.data?.data ||
        res.data?.bugs ||
        (Array.isArray(res.data) ? res.data : []);

      setBugs(Array.isArray(bugData) ? bugData : []);
    } catch (error) {
      console.error("Fetch bugs error:", error);
      setBugs([]);
      setBugError("Failed to load bugs");
    } finally {
      setBugLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchBugs();
  }, [fetchData, refreshKey]);

  const handleRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleUpdateStatus = async (bugId, newStatus) => {
    try {
      await API.put(`/bugs/${bugId}`, { status: newStatus });
      setBugs((prev) =>
        prev.map((b) => (b._id === bugId ? { ...b, status: newStatus } : b)),
      );
    } catch {
      setBugError("Failed to update bug status");
    }
  };

  const filteredBugs = bugs.filter((b) => {
    if (filterSeverity !== "ALL" && b.severity !== filterSeverity) return false;
    if (filterStatus !== "ALL" && b.status !== filterStatus) return false;
    return true;
  });

  const bugCounts = {
    total: bugs.length,
    open: bugs.filter((b) => b.status === "OPEN").length,
    progress: bugs.filter((b) => b.status === "IN_PROGRESS").length,
    resolved: bugs.filter((b) => b.status === "RESOLVED").length,
    critical: bugs.filter((b) => b.severity === "CRITICAL").length,
  };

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

  const today = new Date();
  const m = {
    totalTasks: tasks.length,
    todoTasks: tasks.filter((t) => t.status === "TODO").length,
    inProgressTasks: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    qaTestingTasks: tasks.filter((t) => t.status === "QA_TESTING").length,
    completedTasks: tasks.filter((t) => t.status === "DONE").length,
    overdueTasks: tasks.filter(
      (t) => new Date(t.dueDate) < today && t.status !== "DONE",
    ).length,
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => p.status === "Active").length,
    highPriority: tasks.filter((t) => t.priority === "High").length,
    medPriority: tasks.filter((t) => t.priority === "Medium").length,
    lowPriority: tasks.filter((t) => t.priority === "Low").length,
    completionRate:
      tasks.length > 0
        ? Math.round(
            (tasks.filter((t) => t.status === "DONE").length / tasks.length) *
              100,
          )
        : 0,
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", Ic: Icon.Dashboard },
    { id: "projects", label: "Projects", Ic: Icon.Projects },
    { id: "sprints", label: "Sprints", Ic: Icon.Sprints },
    { id: "tasks", label: "Tasks", Ic: Icon.Tasks },
    { id: "bugs", label: "Bug Reports", Ic: BugIcon },
    { id: "settings", label: "Settings", Ic: Icon.Settings },
  ];
  const permissions = [
    {
      label: "Create Projects",
      desc: "Can create and manage new projects",
      allowed: true,
    },
    {
      label: "Edit Projects",
      desc: "Can update project details, deadlines and status",
      allowed: true,
    },
    {
      label: "Assign Team Members",
      desc: "Can assign developers and QA to projects",
      allowed: true,
    },
    {
      label: "Create Tasks",
      desc: "Can create and distribute tasks to team members",
      allowed: true,
    },
    {
      label: "Manage Sprints",
      desc: "Can create sprint plans and track progress",
      allowed: true,
    },
    {
      label: "View Reports",
      desc: "Can access productivity and progress reports",
      allowed: true,
    },
    {
      label: "Approve Users",
      desc: "Only Admin can approve or reject accounts",
      allowed: false,
    },
    {
      label: "Manage Roles",
      desc: "Only Admin can change employee roles",
      allowed: false,
    },
    {
      label: "Delete Users",
      desc: "Restricted to administrator access only",
      allowed: false,
    },
    {
      label: "Global Settings",
      desc: "Only Admin can manage full system settings",
      allowed: false,
    },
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
        {/* Top Logo + Toggle */}
        <div className="h-16 px-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0">
              <div className="w-4 h-4 rounded-md bg-slate-900" />
            </div>

            {sidebarOpen && (
              <div>
                <p className="text-white text-sm font-bold leading-none">
                  {/* WorkSpace */}
                  Project Manager
                </p>
                <p className="text-slate-400 text-[10px] mt-1">
                  Project Manager
                </p>
              </div>
            )}
          </div>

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
            <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>

            {sidebarOpen && (
              <div className="min-w-0">
                <p className="text-white text-xs font-semibold truncate">
                  {user?.name}
                </p>
                <p className="text-slate-400 text-[10px] truncate">
                  {user?.email}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map(({ id, label, Ic }) => {
            const active = activeTab === id;

            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center rounded-xl transition-all duration-200 ${
                  sidebarOpen
                    ? "gap-3 px-3 py-2.5 justify-start"
                    : "justify-center py-3"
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
                : "flex justify-center py-3"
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
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          sidebarOpen ? "ml-56" : "ml-16"
        }`}
      >
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h1 className="text-base font-bold text-slate-800">
              {activeTab === "dashboard" && "Overview"}
              {activeTab === "projects" && "Projects"}
              {activeTab === "sprints" && "Sprints"}
              {activeTab === "tasks" && "Tasks"}
              {activeTab === "bugs" && "Bug Reports"}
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

          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
              <Icon.User />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-violet-600 font-semibold">
                Project Manager
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {/* ── DASHBOARD ──────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <div className="space-y-5 max-w-5xl">
              {/* Metric cards with bugs */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Tasks",
                    value: m.totalTasks,
                    sub: `${m.completedTasks} completed`,
                    dark: true,
                    Ic: Icon.Tasks,
                  },
                  {
                    label: "Total Bugs",
                    value: bugCounts.total,
                    sub: `${bugCounts.open} open`,
                    Ic: BugIcon,
                  },
                  {
                    label: "Total Projects",
                    value: m.totalProjects,
                    sub: `${m.activeProjects} active`,
                    dark: false,
                    Ic: Icon.Projects,
                  },
                  {
                    label: "Critical Bugs",
                    value: bugCounts.critical,
                    sub: "high priority",
                    Ic: Icon.Alert,
                    warn: bugCounts.critical > 0,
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
                        className={`w-6 h-6 rounded flex items-center justify-center ${card.dark ? "bg-slate-700 text-slate-300" : card.warn ? "bg-red-50 text-red-500" : "bg-slate-100 text-slate-500"}`}
                      >
                        <card.Ic />
                      </div>
                    </div>
                    <p
                      className={`text-3xl font-bold ${card.dark ? "text-white" : card.warn ? "text-red-600" : "text-slate-800"}`}
                    >
                      {card.value}
                    </p>
                    <p
                      className={`text-[11px] mt-1 ${card.dark ? "text-slate-400" : "text-slate-400"}`}
                    >
                      {card.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Completion Rate
                  </p>
                  <div className="flex items-center gap-4">
                    <DonutChart
                      value={m.completedTasks}
                      total={m.totalTasks}
                      label="tasks done"
                    />
                    <div className="space-y-2 flex-1">
                      {[
                        { label: "Todo", val: m.todoTasks, color: "#cbd5e1" },
                        {
                          label: "In Progress",
                          val: m.inProgressTasks,
                          color: "#3b82f6",
                        },
                        {
                          label: "QA Testing",
                          val: m.qaTestingTasks,
                          color: "#8b5cf6",
                        },
                        {
                          label: "Done",
                          val: m.completedTasks,
                          color: "#0f172a",
                        },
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

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Tasks by Status
                  </p>
                  <div className="space-y-3">
                    <HBar
                      label="Todo"
                      count={m.todoTasks}
                      total={m.totalTasks}
                      color="#cbd5e1"
                    />
                    <HBar
                      label="In Progress"
                      count={m.inProgressTasks}
                      total={m.totalTasks}
                      color="#3b82f6"
                    />
                    <HBar
                      label="QA Testing"
                      count={m.qaTestingTasks}
                      total={m.totalTasks}
                      color="#8b5cf6"
                    />
                    <HBar
                      label="Completed"
                      count={m.completedTasks}
                      total={m.totalTasks}
                      color="#0f172a"
                    />
                    <HBar
                      label="Overdue"
                      count={m.overdueTasks}
                      total={m.totalTasks}
                      color="#ef4444"
                    />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Tasks by Priority
                  </p>
                  <BarChart
                    data={[
                      {
                        label: "High",
                        value: m.highPriority,
                        color: "#dc2626",
                      },
                      {
                        label: "Medium",
                        value: m.medPriority,
                        color: "#f59e0b",
                      },
                      { label: "Low", value: m.lowPriority, color: "#94a3b8" },
                    ]}
                  />
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                    <Icon.TrendUp />
                    <span>{m.completionRate}% overall rate</span>
                  </div>
                </div>
              </div>

              {/* Project health table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">
                    Project Health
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
                ) : projects.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No projects yet
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {projects.slice(0, 5).map((p) => (
                      <div
                        key={p._id}
                        className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition gap-4"
                      >
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <div
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                p.status === "Active"
                                  ? "#059669"
                                  : p.status === "Planning"
                                    ? "#7c3aed"
                                    : "#94a3b8",
                            }}
                          />
                          <p className="text-xs font-medium text-slate-700 truncate">
                            {p.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge
                            label={p.status}
                            variant={
                              p.status === "Active"
                                ? "active"
                                : p.status === "Planning"
                                  ? "planning"
                                  : "completed"
                            }
                          />
                          <Badge
                            label={p.priority}
                            variant={
                              p.priority === "High"
                                ? "high"
                                : p.priority === "Medium"
                                  ? "medium"
                                  : "low"
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Overdue alert */}
              {m.overdueTasks > 0 && (
                <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <div className="text-red-500 shrink-0">
                    <Icon.Alert />
                  </div>
                  <p className="text-xs text-red-700 font-medium">
                    <span className="font-bold">
                      {m.overdueTasks} task{m.overdueTasks > 1 ? "s" : ""}
                    </span>{" "}
                    overdue — review and reassign as needed.
                  </p>
                  <button
                    onClick={() => setActiveTab("tasks")}
                    className="ml-auto text-[11px] text-red-600 font-semibold hover:underline shrink-0"
                  >
                    View Tasks →
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "projects" && (
            <ProjectsPage onRefresh={handleRefresh} />
          )}
          {activeTab === "sprints" && <SprintPage onRefresh={handleRefresh} />}
          {activeTab === "tasks" && <TasksPage onRefresh={handleRefresh} />}

          {/* ── BUG REPORTS TAB ─────────────────────────────────────────────── */}
          {activeTab === "bugs" && (
            <div className="max-w-5xl space-y-4">
              {bugError && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg text-xs mb-4">
                  <Icon.Alert />
                  {bugError}
                  <button onClick={() => setBugError("")} className="ml-auto">
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              )}

              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Bug Reports
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {bugs.length} total bug{bugs.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={fetchBugs}
                    disabled={bugLoading}
                    className="flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-50 transition disabled:opacity-60"
                  >
                    <svg
                      className="w-3 h-3"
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
              {!bugLoading && bugs.length > 0 && (
                <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                  <select
                    className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                  >
                    <option value="ALL">All Severity</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                  <select
                    className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="ALL">All Status</option>
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="WONT_FIX">Won't Fix</option>
                  </select>
                  {(filterSeverity !== "ALL" || filterStatus !== "ALL") && (
                    <button
                      onClick={() => {
                        setFilterSeverity("ALL");
                        setFilterStatus("ALL");
                      }}
                      className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition ml-auto"
                    >
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      Clear
                    </button>
                  )}
                  <span className="ml-auto text-sm text-slate-500 font-medium">
                    {filteredBugs.length} result
                    {filteredBugs.length !== 1 ? "s" : ""}
                  </span>
                </div>
              )}

              {/* Bug List */}
              {bugLoading ? (
                <div className="flex items-center justify-center py-16 bg-white rounded-xl border border-slate-200">
                  <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : bugs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-14 text-center">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                    <BugIcon />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    No bugs reported yet
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    No issues found in your projects
                  </p>
                </div>
              ) : filteredBugs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <p className="text-sm font-semibold text-slate-600">
                    No bugs match your filters
                  </p>
                  <button
                    onClick={() => {
                      setFilterSeverity("ALL");
                      setFilterStatus("ALL");
                    }}
                    className="mt-2 text-xs text-slate-400 hover:text-slate-700 transition"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBugs.slice(0, 20).map((bug) => {
                    const sev = SEVERITY[bug.severity] || SEVERITY.MEDIUM;
                    return (
                      <div
                        key={bug._id}
                        className={`bg-white rounded-xl border-l-4 border shadow-sm p-4 hover:shadow-md transition-all ${sev.accent}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="text-sm font-bold text-slate-800 truncate max-w-[300px]">
                                {bug.title}
                              </h3>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${sev.badge}`}
                              >
                                {sev.label}
                              </span>
                            </div>
                            {bug.description && (
                              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-2">
                                {bug.description}
                              </p>
                            )}
                            <div className="flex items-center gap-3 text-[11px] text-slate-400 flex-wrap">
                              {bug.createdAt && (
                                <span>
                                  Reported{" "}
                                  {new Date(bug.createdAt).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    },
                                  )}
                                </span>
                              )}
                              {bug.reportedBy &&
                                typeof bug.reportedBy === "object" && (
                                  <span>
                                    by{" "}
                                    <span className="font-semibold text-slate-600">
                                      {bug.reportedBy.name}
                                    </span>
                                  </span>
                                )}
                            </div>
                          </div>
                          <div className="shrink-0 flex flex-col items-end gap-2">
                            <StatusSelect
                              value={bug.status || "OPEN"}
                              onChange={(val) =>
                                handleUpdateStatus(bug._id, val)
                              }
                            />
                            <button
                              onClick={() => handleViewBug(bug)}
                              className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Critical alert */}
              {bugCounts.critical > 0 && (
                <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <div className="text-red-500 shrink-0">
                    <Icon.Alert />
                  </div>
                  <p className="text-xs text-red-700 font-medium">
                    <span className="font-bold">
                      {bugCounts.critical} critical
                    </span>{" "}
                    bug{bugCounts.critical > 1 ? "s" : ""} require immediate
                    attention
                  </p>
                </div>
              )}

              {/* Bug Detail Modal */}
              <BugDetailModal
                bug={selectedBug}
                isOpen={showBugModal}
                onClose={handleCloseBugModal}
                onDelete={handleDeleteBug}
                canDelete={user?.role === "ADMIN"}
              />
            </div>
          )}
          {/*Settings  */}

          {activeTab === "settings" && (
            <div className="max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Profile Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="text-sm font-bold text-slate-800">
                    Profile Information
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Your manager account details
                  </p>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-lg font-bold">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {user?.name}
                      </p>
                      <p className="text-xs text-slate-500">{user?.email}</p>

                      <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200 font-semibold">
                        PROJECT MANAGER
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {[
                      { label: "Full Name", value: user?.name },
                      { label: "Email", value: user?.email },
                      { label: "Role", value: "Project Manager" },
                      { label: "Status", value: "Active" },
                    ].map((row, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center border-b border-slate-100 pb-2 last:border-0"
                      >
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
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

              {/* Permissions Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="text-sm font-bold text-slate-800">
                    Manager Permissions
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Access rights for managing projects & teams
                  </p>
                </div>

                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {permissions.map((p, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border p-3 transition ${
                        p.allowed
                          ? "bg-emerald-50 border-emerald-100"
                          : "bg-slate-50 border-slate-200 opacity-70"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            p.allowed
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-300 text-white"
                          }`}
                        >
                          {p.allowed ? <Icon.Check /> : <Icon.X />}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-800">
                            {p.label}
                          </p>

                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {p.desc}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Access */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="text-sm font-bold text-slate-800">
                    Manager Access Points
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Main tools available in dashboard
                  </p>
                </div>

                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    "Create Projects",
                    "Assign Team Members",
                    "Manage Tasks",
                    "Track Sprint Progress",
                    "View Reports",
                    "Approve Workflow",
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold">
                        ✓
                      </span>

                      <span className="text-xs font-medium text-slate-700">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
