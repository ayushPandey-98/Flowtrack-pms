import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/NotificationBell";
import { API, deleteBug } from "../services/api";
import ProjectsPage from "./ProjectPage";
import TasksPage from "./TaskPage";
import SprintPage from "./SprintPage";
import ReportsPage from "./ReportsPage";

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
import Icons from "../components/Icons";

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
  const [bugSearch, setBugSearch] = useState("");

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
    // SEARCH
    const matchesSearch =
      !bugSearch ||
      b.title?.toLowerCase().includes(bugSearch.toLowerCase()) ||
      b.description?.toLowerCase().includes(bugSearch.toLowerCase()) ||
      b.status?.toLowerCase().includes(bugSearch.toLowerCase()) ||
      b.severity?.toLowerCase().includes(bugSearch.toLowerCase()) ||
      b.reportedBy?.name?.toLowerCase().includes(bugSearch.toLowerCase());

    // SEVERITY
    if (filterSeverity !== "ALL" && b.severity !== filterSeverity) return false;

    // STATUS
    if (filterStatus !== "ALL" && b.status !== filterStatus) return false;

    return matchesSearch;
  });

  const bugCounts = {
    total: bugs.length,
    open: bugs.filter((b) => b.status === "OPEN").length,
    progress: bugs.filter((b) => b.status === "IN_PROGRESS").length,
    resolved: bugs.filter((b) => b.status === "RESOLVED").length,
    critical: bugs.filter((b) => b.severity === "CRITICAL").length,
  };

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

  const toDay = (d) => {
    const x = new Date(d);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate());
  };

  const today = toDay(new Date());
  const m = {
    totalTasks: tasks.length,
    todoTasks: tasks.filter((t) => t.status === "TODO").length,
    inProgressTasks: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    qaTestingTasks: tasks.filter((t) => t.status === "QA_TESTING").length,
    completedTasks: tasks.filter((t) => t.status === "DONE").length,
    overdueTasks: tasks.filter((t) => {
      if (!t.dueDate) return false;
      const dueDay = toDay(t.dueDate);
      return dueDay < today && t.status !== "DONE";
    }).length,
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
    { id: "dashboard", label: "Dashboard", Ic: Icons.Dashboard },
    { id: "projects", label: "Projects", Ic: Icons.Projects },
    { id: "tasks", label: "Tasks", Ic: Icons.Tasks },
    { id: "sprints", label: "Sprints", Ic: Icons.Sprints },

    { id: "bugs", label: "Bug Reports", Ic: BugIcon },
    { id: "reports", label: "Reports", Ic: Icons.Reports },
    { id: "settings", label: "Settings", Ic: Icons.Settings },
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
            <Icons.Logout />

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

          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
              <Icons.User />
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
                    Ic: Icons.Tasks,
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
                    Ic: Icons.Projects,
                  },
                  {
                    label: "Critical Bugs",
                    value: bugCounts.critical,
                    sub: "high priority",
                    Ic: Icons.Alert,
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
                    <Icons.TrendUp />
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
                    <Icons.Alert />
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

          {/* ── REPORTS TAB ─────────────────────────────────────────────────── */}
          {activeTab === "reports" && (
            <ReportsPage
              metrics={null}
              projects={projects}
              tasks={tasks}
              bugs={bugs}
            />
          )}

          {/* ── BUG REPORTS TAB ─────────────────────────────────────────────── */}
          {activeTab === "bugs" && (
            <div className="space-y-5 w-full overflow-hidden">
              {/* ERROR */}
              {bugError && (
                <div
                  className="
          flex items-center gap-3
          rounded-2xl border border-red-200
          bg-red-50 px-4 py-3
          text-sm text-red-700
        "
                >
                  <div className="text-red-500">
                    <Icons.Alert />
                  </div>

                  <p className="font-medium">{bugError}</p>

                  <button
                    onClick={() => setBugError("")}
                    className="
            ml-auto rounded-lg p-1
            hover:bg-red-100 transition
          "
                  >
                    <svg
                      className="w-4 h-4"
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

              {/* TOP HEADER */}
              <div className="flex items-center justify-between gap-2">
                {/* LEFT */}
                <div className="min-w-0">
                  <h2 className="text-sm text-slate-700 leading-none">
                    Bug Reports
                  </h2>

                  <p className="text-[11px] text-slate-400 mt-1">
                    {bugs.length} bugs
                  </p>
                </div>

                {/* RIGHT */}
                <button
                  onClick={fetchBugs}
                  disabled={bugLoading}
                  className="
      h-8
      inline-flex items-center gap-1.5
      rounded-lg
      border border-slate-200
      bg-white
      px-3
      text-[11px]
      text-slate-600
      hover:bg-slate-50
      transition
      disabled:opacity-60
    "
                >
                  <svg
                    className={`w-3.5 h-3.5 ${
                      bugLoading ? "animate-spin" : ""
                    }`}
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

              {/* SUMMARY CARDS */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  {
                    label: "Total",
                    value: bugs.length,
                    bg: "bg-slate-900",
                    text: "text-white",
                    icon: <BugIcon />,
                  },
                  {
                    label: "Critical",
                    value: bugCounts.critical || 0,
                    bg: "bg-red-50",
                    text: "text-red-600",
                    icon: <Icons.Alert />,
                  },
                  {
                    label: "Open",
                    value: bugs.filter((b) => b.status === "OPEN").length || 0,
                    bg: "bg-orange-50",
                    text: "text-orange-600",
                    icon: <Icons.Clock />,
                  },
                  {
                    label: "Progress",
                    value:
                      bugs.filter((b) => b.status === "IN_PROGRESS").length ||
                      0,
                    bg: "bg-blue-50",
                    text: "text-blue-600",
                    icon: <Icons.TrendUp />,
                  },
                  {
                    label: "Resolved",
                    value:
                      bugs.filter((b) => b.status === "RESOLVED").length || 0,
                    bg: "bg-emerald-50",
                    text: "text-emerald-600",
                    icon: <Icons.CheckCircle />,
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="
        border border-slate-200
        rounded-xl
        bg-white
        px-3 py-3
      "
                  >
                    <div className="flex items-center gap-2.5">
                      {/* ICON */}
                      <div
                        className={`
            h-9 w-9 rounded-lg
            flex items-center justify-center
            shrink-0
            ${card.bg} ${card.text}
          `}
                      >
                        {card.icon}
                      </div>

                      {/* CONTENT */}
                      <div className="min-w-0">
                        <p
                          className="
              text-[10px]
              font-semibold
              uppercase
              tracking-wide
              text-slate-500
              leading-none
            "
                        >
                          {card.label}
                        </p>

                        <h3
                          className="
              mt-1
              text-xl
              font-black
              leading-none
              text-slate-900
            "
                        >
                          {card.value}
                        </h3>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* FILTERS */}
              {!bugLoading && bugs.length > 0 && (
                <div
                  className="
      flex flex-col lg:flex-row lg:items-center
      gap-2
      border border-slate-200
      rounded-xl
      bg-white
      px-2 py-2
    "
                >
                  {/* LEFT */}
                  <div className="flex flex-1 flex-col sm:flex-row gap-2">
                    {/* SEARCH */}
                    <div className="relative flex-1 min-w-0">
                      <svg
                        className="
            absolute left-3 top-1/2 -translate-y-1/2
            w-3.5 h-3.5 text-slate-400
          "
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>

                      <input
                        type="text"
                        placeholder="Search bugs..."
                        value={bugSearch}
                        onChange={(e) => setBugSearch(e.target.value)}
                        className="
            h-9 w-full
            rounded-lg
            border border-slate-200
            bg-slate-50
            pl-9 pr-3
            text-xs text-slate-700
            outline-none
            focus:border-blue-400
            focus:bg-white
          "
                      />
                    </div>

                    {/* SEVERITY */}
                    <select
                      className="
          h-9
          rounded-lg
          border border-slate-200
          bg-slate-50
          px-3
          text-xs text-slate-700
          outline-none
          focus:border-blue-400
        "
                      value={filterSeverity}
                      onChange={(e) => setFilterSeverity(e.target.value)}
                    >
                      <option value="ALL">Severity</option>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>

                    {/* STATUS */}
                    <select
                      className="
          h-9
          rounded-lg
          border border-slate-200
          bg-slate-50
          px-3
          text-xs text-slate-700
          outline-none
          focus:border-blue-400
        "
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="ALL">Status</option>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="WONT_FIX">Won't Fix</option>
                    </select>
                  </div>

                  {/* RIGHT */}
                  <div className="flex items-center gap-2 shrink-0">
                    {(filterSeverity !== "ALL" ||
                      filterStatus !== "ALL" ||
                      bugSearch) && (
                      <button
                        onClick={() => {
                          setFilterSeverity("ALL");
                          setFilterStatus("ALL");
                          setBugSearch("");
                        }}
                        className="
            h-9
            rounded-lg
            border border-slate-200
            bg-slate-50
            px-3
            text-[11px]
            font-semibold
            text-slate-600
            hover:bg-slate-100
            transition
          "
                      >
                        Clear
                      </button>
                    )}

                    <div
                      className="
          h-9
          flex items-center
          rounded-lg
          bg-slate-900
          px-3
          text-[11px]
          font-bold
          text-white
        "
                    >
                      {filteredBugs.length}
                    </div>
                  </div>
                </div>
              )}

              {/* LOADING */}
              {bugLoading ? (
                <div
                  className="
          flex flex-col items-center justify-center
          rounded-2xl border border-slate-200
          bg-white py-20
        "
                >
                  <div className="h-10 w-10 rounded-full border-4 border-slate-200 border-t-slate-900 animate-spin" />

                  <p className="mt-4 text-sm font-medium text-slate-500">
                    Loading bugs...
                  </p>
                </div>
              ) : bugs.length === 0 ? (
                <div
                  className="
          rounded-2xl border border-slate-200
          bg-white py-20 text-center
        "
                >
                  <div
                    className="
            mx-auto mb-4 flex h-16 w-16
            items-center justify-center
            rounded-full bg-slate-100 text-slate-300
          "
                  >
                    <BugIcon />
                  </div>

                  <h3 className="text-lg font-bold text-slate-700">
                    No bugs reported
                  </h3>

                  <p className="mt-2 text-sm text-slate-400">
                    Everything looks stable right now
                  </p>
                </div>
              ) : filteredBugs.length === 0 ? (
                <div
                  className="
          rounded-2xl border border-slate-200
          bg-white py-16 text-center
        "
                >
                  <h3 className="text-lg font-bold text-slate-700">
                    No matching bugs found
                  </h3>

                  <button
                    onClick={() => {
                      setFilterSeverity("ALL");
                      setFilterStatus("ALL");
                    }}
                    className="
            mt-4 rounded-xl bg-slate-900
            px-5 py-3 text-sm font-semibold text-white
          "
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
    {filteredBugs.slice(0, 20).map((bug) => {
  const sev = SEVERITY[bug.severity] || SEVERITY.MEDIUM;

  return (
    <div
      key={bug._id}
      className={`
        border border-slate-200
        border-l-[3px]
        rounded-xl
        bg-white
        px-3 py-2.5
        ${sev.accent}
      `}
    >
      <div className="flex items-start justify-between gap-3">
        {/* LEFT */}
        <div className="min-w-0 flex-1">
          {/* TOP */}
          <div className="flex items-center gap-2 min-w-0">
            <h3
              className="
                text-[13px]
                text-slate-700
                truncate
              "
            >
              {bug.title}
            </h3>

            <span
              className={`
                shrink-0
                rounded-md
                px-1.5 py-0.5
                text-[9px]
                border
                ${sev.badge}
              `}
            >
              {sev.label}
            </span>
          </div>

          {/* DESC */}
          {bug.description && (
            <p
              className="
                mt-1
                text-[11px]
                leading-4
                text-slate-400
                line-clamp-1
              "
            >
              {bug.description}
            </p>
          )}

          {/* META */}
          <div
            className="
              mt-1.5
              flex flex-wrap items-center gap-2
              text-[10px]
              text-slate-400
            "
          >
            {bug.createdAt && (
              <span>
                {new Date(
                  bug.createdAt,
                ).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}

            {bug.reportedBy &&
              typeof bug.reportedBy === "object" && (
                <span className="truncate">
                  {bug.reportedBy.name}
                </span>
              )}
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-[118px]">
            <StatusSelect
              value={bug.status || "OPEN"}
              onChange={(val) =>
                handleUpdateStatus(bug._id, val)
              }
            />
          </div>

          <button
            onClick={() => handleViewBug(bug)}
            className="
              h-8
              rounded-lg
              border border-slate-200
              bg-slate-50
              px-2.5
              text-[10px]
              text-slate-600
              hover:bg-slate-100
              transition
            "
          >
            View
          </button>
        </div>
      </div>
    </div>
  );
})}
                </div>
              )}

              {/* CRITICAL ALERT */}
              {bugCounts.critical > 0 && (
                <div
                  className="
          flex items-center gap-4
          rounded-2xl border border-red-200
          bg-red-50 px-5 py-4
        "
                >
                  <div
                    className="
            flex h-12 w-12 items-center justify-center
            rounded-2xl bg-red-100 text-red-600
          "
                  >
                    <Icons.Alert />
                  </div>

                  <div>
                    <h4 className="font-bold text-red-700">
                      Critical Issues Detected
                    </h4>

                    <p className="text-sm text-red-600 mt-1">
                      {bugCounts.critical} critical bug
                      {bugCounts.critical > 1 ? "s" : ""}
                      require immediate attention
                    </p>
                  </div>
                </div>
              )}

              {/* MODAL */}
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
                          {p.allowed ? <Icons.Check /> : <Icons.X />}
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
