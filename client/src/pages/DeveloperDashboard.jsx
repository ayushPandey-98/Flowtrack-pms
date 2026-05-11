import { useState, useEffect } from "react";
import { getTask, addTaskComment } from "../services/api";
import TaskViewModal from "../components/TaskViewModal";
import CreateTaskModal from "../components/CreateTaskModal";
import NotificationBell from "../components/NotificationBell";
import { useNavigate } from "react-router-dom";
import { API } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SprintPage from "./SprintPage";
import ProjectsPage from "./ProjectPage";

import { toast } from "sonner";

// ── SVG Icon Components ──────────────────────────────────────────────────────
const Icon = {
  Dashboard: () => (
    <svg
      width="16"
      height="16"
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
      width="16"
      height="16"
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
      width="16"
      height="16"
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
  Sprints: () => (
    <svg
      width="16"
      height="16"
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
  Reports: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  Logout: () => (
    <svg
      width="16"
      height="16"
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
      width="14"
      height="14"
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
  Clock: () => (
    <svg
      width="16"
      height="16"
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
  Alert: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),

  Folder: () => (
    <svg
      width="18"
      height="18"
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
  Eye: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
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
  Edit: () => (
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
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
),
  TrendUp: () => (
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
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  Plus: () => (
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
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
};

// ── Donut Chart ───────────────────────────────────────────────────────────────
function DonutChart({ completed, total }) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const r = 36,
    cx = 44,
    cy = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="flex items-center gap-4">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="10"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#0f172a"
          strokeWidth="10"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />

        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>
      <div>
        <p className="text-xs text-slate-500 mb-1">Completion</p>
        <p className="text-sm font-semibold text-slate-800">
          {completed} / {total} done
        </p>
      </div>
    </div>
  );
}

// ── Bar Chart ─────────────────────────────────────────────────────────────────
function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2 h-24">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1">
          <span className="text-xs font-semibold text-slate-700">
            {d.value}
          </span>
          <div
            className="w-full rounded-t-sm"
            style={{
              height: `${(d.value / max) * 72}px`,
              minHeight: d.value > 0 ? "4px" : "0",
              backgroundColor: d.color,
              transition: "height 0.5s ease",
            }}
          />
          <span className="text-[10px] text-slate-500 text-center leading-tight">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Mini Progress Bar ─────────────────────────────────────────────────────────
function ProgressBar({ value, color = "#0f172a" }) {
  return (
    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
      <div
        className="h-1.5 rounded-full transition-all duration-500"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </div>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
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

function getStatusVariant(s) {
  if (!s) return "default";
  const m = {
    DONE: "done",
    IN_PROGRESS: "progress",
    TODO: "todo",
    Active: "active",
    Planning: "planning",
  };
  return m[s] || "default";
}
function getPriorityVariant(p) {
  const m = { High: "high", Medium: "medium", Low: "low" };
  return m[p] || "default";
}

// ══════════════════════════════════════════════════════════════════════════════
export default function DeveloperDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [userProjects, setUserProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // View modal states
  const [showViewModal, setShowViewModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetails, setTaskDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [taskLoading, setTaskLoading] = useState(false);
  const [commentLoading, setCommentLoading] = useState(false);
  const [updatingTask, setUpdatingTask] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // StatusSelect component for Developer
  const StatusSelect = ({ value, onChange, task }) => {
    const colors = {
      TODO: "bg-slate-50 text-slate-600 border-slate-200",
      IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
      QA_TESTING: "bg-purple-50 text-purple-700 border-purple-200",
      DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };

    // For self-created tasks, allow all statuses
    const isSelfCreated =
      task?.createdBy?._id === user?._id || task?.createdBy === user?._id;
    const options = isSelfCreated
      ? ["TODO", "IN_PROGRESS", "QA_TESTING", "DONE"]
      : ["TODO", "IN_PROGRESS", "QA_TESTING"];

    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`text-[11px] font-semibold border rounded px-2 py-1 cursor-pointer focus:outline-none appearance-none pr-6 bg-white ${colors[value] || colors.TODO}`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
          backgroundPosition: "right 0.5rem center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "1.2em 1.2em",
        }}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt === "IN_PROGRESS"
              ? "In Progress"
              : opt === "QA_TESTING"
                ? "QA Testing"
                : opt}
          </option>
        ))}
      </select>
    );
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setUpdatingTask(taskId);
      await API.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
      );
    } catch (err) {
      console.error("Status update failed:", err);
      alert("Failed to update status");
    } finally {
      setUpdatingTask(null);
    }
  };

  // Task view functions
  const fetchTaskDetails = async (taskId) => {
    try {
      setTaskLoading(true);
      const response = await getTask(taskId);
      const task = response.data.data || response.data;
      setTaskDetails(task);
      setComments(task.comments || []);
    } catch (error) {
      console.error("Error fetching task details:", error);
      alert("Failed to load task comments. Please try again.");
    } finally {
      setTaskLoading(false);
    }
  };

  const handleViewTask = async (task) => {
    setSelectedTask(task);
    await fetchTaskDetails(task._id);
    setShowViewModal(true);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    try {
      setCommentLoading(true);
      const response = await addTaskComment(
        selectedTask._id,
        newComment.trim(),
      );
      setComments(response.data.data);
      setNewComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
      alert("Failed to add comment");
    } finally {
      setCommentLoading(false);
    }
  };

  const getProjectName = (p) => {
    if (typeof p === "object" && p?.name) return p.name;
    return projects.find((pr) => pr._id === p)?.name || "—";
  };

  const getAssigneeName = (a) => {
    if (typeof a === "object" && a?.name) return a.name;
    // Since it's developer dashboard, assignee is usually self
    return user?.name || "You";
  };

  useEffect(() => {
    window.history.replaceState(null, "", window.location.href);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const projectsRes = await API.get("/projects");
        const allProjects = projectsRes.data;
        setProjects(allProjects);

        // Filter projects where user is a team member
        const userAssignedProjects = allProjects.filter((project) =>
          project.teamMembers?.some(
            (member) =>
              (typeof member === "object" ? member._id : member) === user?._id,
          ),
        );
        setUserProjects(userAssignedProjects);

        try {
          const tasksRes = await API.get("/tasks");
          const allTasks = tasksRes.data?.data || tasksRes.data || [];
          // Filter user's assigned tasks (multi-assignee support)
          const employeeTasks = allTasks.filter((task) => {
            const assigneeIds =
              task.assignees?.map((a) => (typeof a === "object" ? a._id : a)) ||
              [];

            const createdById =
              typeof task.createdBy === "object"
                ? task.createdBy?._id
                : task.createdBy;

            return assigneeIds.includes(user?._id) || createdById === user?._id;
          });
          setTasks(employeeTasks);
        } catch {
          setTasks([]);
        }
      } catch (err) {
        console.error("❌ Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user?._id]);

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
  const metrics = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === "DONE").length,
    inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    qaTesting: tasks.filter((t) => t.status === "QA_TESTING").length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    overdue: tasks.filter(
      (t) => new Date(t.dueDate) < today && t.status !== "DONE",
    ).length,
    rate:
      tasks.length > 0
        ? Math.round(
            (tasks.filter((t) => t.status === "DONE").length / tasks.length) *
              100,
          )
        : 0,
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", Icon: Icon.Dashboard },
    { id: "projects", label: "My Projects", Icon: Icon.Projects },
    { id: "sprints", label: "Sprints", Icon: Icon.Sprints },
    { id: "tasks", label: "My Tasks", Icon: Icon.Tasks },
    { id: "reports", label: "Reports", Icon: Icon.Reports },
    { id: "settings", label: "Settings", Icon: Icon.Settings },
  ];

 const permissions = [
  {
    label: "View Assigned Projects",
    desc: "Access projects where you are added as a team member",
    allowed: true,
  },
  {
    label: "View Assigned Tasks",
    desc: "See tasks assigned by Admin, PM, or Team Lead",
    allowed: true,
  },
  {
    label: "Create Personal Tasks",
    desc: "Create self-managed development tasks inside assigned projects",
    allowed: true,
  },
  {
    label: "Update Task Status",
    desc: "Move tasks between TODO, In Progress, QA Testing, and Done",
    allowed: true,
  },
  {
    label: "Add Task Comments",
    desc: "Collaborate with team members through task discussions",
    allowed: true,
  },
  {
    label: "Sprint Access",
    desc: "View sprint progress and assigned sprint tasks",
    allowed: true,
  },
  {
    label: "View Reports",
    desc: "Access personal productivity and task completion reports",
    allowed: true,
  },
  {
    label: "Receive Notifications",
    desc: "Get alerts for task updates, comments, and sprint changes",
    allowed: true,
  },
  {
    label: "Create Projects",
    desc: "Restricted to Admin and Project Manager roles",
    allowed: false,
  },
  {
    label: "Manage Team Members",
    desc: "Only Admin and PM can manage users and permissions",
    allowed: false,
  },
  {
    label: "Delete Projects",
    desc: "Restricted administrative action",
    allowed: false,
  },
  {
    label: "System Settings Access",
    desc: "Only administrators can modify platform settings",
    allowed: false,
  },
];
  return (
    <div
      style={{ fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif" }}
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
                  Developer Portal
                </p>
                {/* <p className="text-slate-400 text-[10px] mt-1">
            Employee Portal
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

        {/* Navigation */}
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map(({ id, label, Icon: NavIcon }) => {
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
                <NavIcon />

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
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          sidebarOpen ? "ml-56" : "ml-16"
        }`}
      >
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h1 className="text-base font-bold text-slate-800">
              {activeTab === "dashboard" && "Overview"}
              {activeTab === "projects" && "My Projects"}
              {activeTab === "sprints" && "Sprints"}
              {activeTab === "tasks" && "My Tasks"}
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
            <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
              <Icon.User />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-600 font-semibold">
                {user?.roles?.join(" / ") || user?.role}
              </span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">
          {/* ── DASHBOARD ──────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <div className="space-y-5 max-w-5xl">
              {/* Metric cards */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Tasks",
                    value: metrics.total,
                    sub: "assigned to you",
                    color: "#0f172a",
                    bg: "bg-slate-900",
                    text: "text-white",
                    Icon: Icon.Tasks,
                  },
                  {
                    label: "Completed",
                    value: metrics.done,
                    sub: `${metrics.rate}% rate`,
                    color: "#059669",
                    bg: "bg-white",
                    text: "text-slate-800",
                    Icon: Icon.Check,
                  },
                  {
                    label: "In Progress",
                    value: metrics.inProgress,
                    sub: "active tasks",
                    color: "#2563eb",
                    bg: "bg-white",
                    text: "text-slate-800",
                    Icon: Icon.Clock,
                  },
                  {
                    label: "Overdue",
                    value: metrics.overdue,
                    sub: "need attention",
                    color: "#dc2626",
                    bg: "bg-white",
                    text: "text-slate-800",
                    Icon: Icon.Alert,
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className={`${card.bg} rounded-xl p-4 border border-slate-200 shadow-sm`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-wide ${i === 0 ? "text-slate-400" : "text-slate-500"}`}
                      >
                        {card.label}
                      </p>
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center ${i === 0 ? "bg-slate-700 text-slate-300" : "bg-slate-100 text-slate-500"}`}
                      >
                        <card.Icon />
                      </div>
                    </div>
                    <p
                      className={`text-3xl font-bold ${i === 0 ? "text-white" : "text-slate-800"}`}
                    >
                      {card.value}
                    </p>
                    <p
                      className={`text-[11px] mt-1 ${i === 0 ? "text-slate-400" : "text-slate-400"}`}
                    >
                      {card.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-3 gap-4">
                {/* Donut + bar */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Task Completion
                  </p>
                  <DonutChart completed={metrics.done} total={metrics.total} />
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Task Breakdown
                  </p>
                  <BarChart
                    data={[
                      { label: "Todo", value: metrics.todo, color: "#cbd5e1" },
                      {
                        label: "Progress",
                        value: metrics.inProgress,
                        color: "#3b82f6",
                      },
                      { label: "Done", value: metrics.done, color: "#0f172a" },
                      {
                        label: "Overdue",
                        value: metrics.overdue,
                        color: "#ef4444",
                      },
                    ]}
                  />
                </div>

                {/* Projects summary */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Projects
                  </p>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                      <Icon.Folder />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-800">
                        {projects.length}
                      </p>
                      <p className="text-[11px] text-slate-400">Assigned</p>
                    </div>
                  </div>
                  <div className="space-y-1.5 mt-3">
                    {[
                      {
                        label: "Active",
                        count: projects.filter((p) => p.status === "Active")
                          .length,
                        color: "#059669",
                      },
                      {
                        label: "Planning",
                        count: projects.filter((p) => p.status === "Planning")
                          .length,
                        color: "#7c3aed",
                      },
                      {
                        label: "Other",
                        count: projects.filter(
                          (p) => !["Active", "Planning"].includes(p.status),
                        ).length,
                        color: "#94a3b8",
                      },
                    ].map((row, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          <span className="text-slate-500">{row.label}</span>
                        </div>
                        <span className="font-bold text-slate-700">
                          {row.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent tasks */}
              {tasks.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-700">
                      Recent Tasks
                    </p>
                    <button
                      onClick={() => setActiveTab("tasks")}
                      className="text-[11px] text-slate-400 hover:text-slate-700 transition"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-50">
                    {tasks.slice(0, 4).map((task) => (
                      <div
                        key={task._id}
                        className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-1.5 h-1.5 rounded-full ${task.status === "DONE" ? "bg-emerald-500" : task.status === "IN_PROGRESS" ? "bg-blue-500" : "bg-slate-300"}`}
                          />
                          <p className="text-xs font-medium text-slate-700">
                            {task.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            label={task.priority}
                            variant={getPriorityVariant(task.priority)}
                          />
                          <Badge
                            label={task.status.replace("_", " ")}
                            variant={getStatusVariant(task.status)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── PROJECTS ───────────────────────────────────────────────── */}
          {activeTab === "projects" && <ProjectsPage onRefresh={() => {}} />}
          {/* ── TASKS ───────────────────────────────────────────── */}
          {activeTab === "tasks" && (
            <>
              <div className="max-w-6xl">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <>
                    {/* Create Task Button */}
                    {userProjects.length > 0 && (
                      <div className="mb-6 right-0 flex justify-end">
                        <button
                          onClick={() => setShowCreateModal(true)}
                          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition shadow-sm"
                        >
                          <Icon.Plus />
                          Create Task
                        </button>
                      </div>
                    )}

                    {/* Empty State */}
                    {tasks.length === 0 ? (
                      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
                          <Icon.Tasks />
                        </div>

                        <p className="text-sm font-semibold text-slate-600">
                          No tasks assigned yet
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          Your manager will assign tasks soon
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Summary */}
                        <div className="grid grid-cols-5 gap-3 mb-4">
                          {[
                            {
                              label: "Total",
                              value: metrics.total,
                              color: "bg-slate-900 text-white",
                            },
                            {
                              label: "To Do",
                              value: metrics.todo,
                              color: "bg-slate-100 text-slate-700",
                            },
                            {
                              label: "In Progress",
                              value: metrics.inProgress,
                              color: "bg-blue-50 text-blue-700",
                            },
                            {
                              label: "QA Testing",
                              value: metrics.qaTesting,
                              color: "bg-purple-50 text-purple-700",
                            },
                            {
                              label: "Done",
                              value: metrics.done,
                              color: "bg-emerald-50 text-emerald-700",
                            },
                          ].map((item, i) => (
                            <div
                              key={i}
                              className={`${item.color} rounded-lg px-3 py-2.5 flex items-center justify-between`}
                            >
                              <span className="text-[11px] font-medium">
                                {item.label}
                              </span>

                              <span className="text-lg font-bold">
                                {item.value}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Table */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200">
                                {[
                                  "Task",
                                  "Project",
                                  "Priority",

                                  "Created",
                                                                    "Due Date",
                                  "Status",
                                  "Actions",
                                ].map((h) => (
                                  <th
                                    key={h}
                                    className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wide"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-50">
                              {tasks.map((task) => {
                                const isOverdue =
                                  new Date(task.dueDate) < today &&
                                  task.status !== "DONE";

                                const isSelfCreated =
                                  task?.createdBy?._id === user?._id ||
                                  task?.createdBy === user?._id;

                                return (
                                  <tr
                                    key={task._id}
                                    className="hover:bg-slate-50"
                                  >
                                    <td className="px-4 py-3 font-medium text-slate-800">
                                      {task.title}
                                    </td>

                                    <td className="px-4 py-3 text-slate-500">
                                      {getProjectName(task.projectId)}
                                    </td>

                                    <td className="px-4 py-3">
                                      <Badge
                                        label={task.priority}
                                        variant={getPriorityVariant(
                                          task.priority,
                                        )}
                                      />
                                    </td>

  <td className="px-4 py-3 text-slate-500">
                                      {task.createdAt
                                        ? new Date(
                                            task.createdAt,
                                          ).toLocaleDateString()
                                        : "—"}
                                    </td>
                                    <td className="px-4 py-3">
                                      <span
                                        className={
                                          isOverdue
                                            ? "text-red-600 font-semibold"
                                            : "text-slate-500"
                                        }
                                      >
                                        {new Date(
                                          task.dueDate,
                                        ).toLocaleDateString()}
                                      </span>
                                    </td>

                                  

                                    <td className="px-4 py-3">
                                      <StatusSelect
                                        value={task.status}
                                        onChange={(newStatus) =>
                                          handleStatusChange(
                                            task._id,
                                            newStatus,
                                          )
                                        }
                                        task={task}
                                      />
                                    </td>

                                    <td className="px-4 py-3 flex gap-1.5">
                                      {isSelfCreated && (
                                        <button
                                          onClick={() => {
                                            setSelectedTask(task);
                                            setShowCreateModal(true);
                                          }}
                                          className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition"
                                          title="Edit task"
                                        >
                                          <Icon.Edit />
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleViewTask(task)}
                                        className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition"
                                        title="View details & comment"
                                      >
                                        <Icon.Eye />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>

              {/* View Task Modal */}
              <TaskViewModal
                isOpen={showViewModal}
                onClose={() => {
                  setShowViewModal(false);
                  setSelectedTask(null);
                  setTaskDetails(null);
                  setComments([]);
                  setNewComment("");
                }}
                selectedTask={selectedTask || taskDetails}
                projects={projects}
                employees={[]}
                comments={comments}
                onAddComment={handleAddComment}
                newComment={newComment}
                onNewCommentChange={setNewComment}
                isLoading={taskLoading || commentLoading}
                getProjectName={getProjectName}
                getAssigneeName={getAssigneeName}
              />

              {/* Create Task Modal */}
              <CreateTaskModal
                isOpen={showCreateModal}
                onClose={() => {
                  setShowCreateModal(false);
                  setSelectedTask(null);
                }}
                onTaskCreated={(newTask) => {
                  if (selectedTask) {
                    // Update existing task
                    setTasks((prev) =>
                      prev.map((t) => (t._id === newTask._id ? newTask : t)),
                    );
                  } else {
                    // Create new task
                    setTasks((prev) => [newTask, ...prev]);
                  }
                  setShowCreateModal(false);
                  setSelectedTask(null);
                }}
                userProjects={userProjects}
                editingTask={selectedTask}
              />
            </>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <div className="space-y-4 max-w-6xl">
              {/* Summary report cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <p className="text-xs font-bold text-slate-700 mb-4">
                    Performance Summary
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        label: "Tasks Completed",
                        value: metrics.done,
                        max: metrics.total,
                        color: "#059669",
                      },
                      {
                        label: "In Progress",
                        value: metrics.inProgress,
                        max: metrics.total,
                        color: "#3b82f6",
                      },
                      {
                        label: "Pending",
                        value: metrics.todo,
                        max: metrics.total,
                        color: "#94a3b8",
                      },
                    ].map((row, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500">{row.label}</span>

                          <span className="font-bold text-slate-700">
                            {row.value} / {row.max}
                          </span>
                        </div>

                        <div className="w-full bg-slate-100 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full transition-all duration-700"
                            style={{
                              width: `${
                                row.max > 0 ? (row.value / row.max) * 100 : 0
                              }%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
                    <Icon.TrendUp />
                    <span>{metrics.rate}% completion rate</span>
                  </div>
                </div>

                {/* Task Distribution */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <p className="text-xs font-bold text-slate-700 mb-4">
                    Task Distribution
                  </p>

                  <div className="flex justify-center">
                    <DonutChart
                      completed={metrics.done}
                      total={metrics.total}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {[
                      {
                        label: "Done",
                        val: metrics.done,
                        color: "#0f172a",
                      },
                      {
                        label: "Progress",
                        val: metrics.inProgress,
                        color: "#3b82f6",
                      },
                      {
                        label: "Todo",
                        val: metrics.todo,
                        color: "#cbd5e1",
                      },
                      {
                        label: "Overdue",
                        val: metrics.overdue,
                        color: "#ef4444",
                      },
                    ].map((d, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-1.5 text-[11px]"
                      >
                        <div
                          className="w-2 h-2 rounded-sm shrink-0"
                          style={{
                            backgroundColor: d.color,
                          }}
                        />

                        <span className="text-slate-500">{d.label}</span>

                        <span className="font-bold text-slate-700 ml-auto">
                          {d.val}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Projects report */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <p className="text-xs font-bold text-slate-700 mb-3">
                  Project Overview
                </p>

                {projects.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No projects assigned yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {projects.map((project) => {
                      const pt = tasks.filter((t) => {
                        const projectId =
                          typeof t.projectId === "object"
                            ? t.projectId?._id
                            : t.projectId;

                        return projectId === project._id;
                      });

                      const pct =
                        pt.length > 0
                          ? Math.round(
                              (pt.filter((t) => t.status === "DONE").length /
                                pt.length) *
                                100,
                            )
                          : 0;

                      return (
                        <div
                          key={project._id}
                          className="flex items-center gap-4"
                        >
                          <p className="text-xs font-medium text-slate-700 w-40 truncate">
                            {project.name}
                          </p>

                          <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full bg-slate-900 transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                              }}
                            />
                          </div>

                          <span className="text-[11px] font-bold text-slate-600 w-9 text-right">
                            {pct}%
                          </span>

                          <Badge
                            label={project.status}
                            variant={getStatusVariant(project.status)}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-xs text-slate-400">
                <div className="flex justify-center">
                  <Icon.Reports />
                </div>

                <p className="mt-2 font-medium text-slate-500">
                  Detailed report export
                </p>

                <p className="mt-0.5">
                  Coming soon — PDF & CSV export will be available here.
                </p>
              </div>
            </div>
          )}
    {/* Settings */}
{activeTab === "settings" && (
  <div className="max-w-6xl space-y-5">

    {/* Top Grid */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-800">
            Developer Profile
          </h3>

          <p className="text-xs text-slate-500 mt-1">
            Account and development access information
          </p>
        </div>

        <div className="p-5">

          {/* User Header */}
          <div className="flex items-center gap-4">

            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-lg font-bold shrink-0">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {user?.name}
              </p>

              <p className="text-xs text-slate-500 truncate">
                {user?.email}
              </p>

              <div className="flex flex-wrap gap-2 mt-2">
                {(user?.roles || [user?.role]).map((role, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Info List */}
          <div className="mt-6 space-y-3">
            {[
              {
                label: "Full Name",
                value: user?.name || "N/A",
              },
              {
                label: "Email Address",
                value: user?.email || "N/A",
              },
              {
                label: "Primary Role",
                value:
                  user?.roles?.join(" / ") ||
                  user?.role ||
                  "Developer",
              },
              {
                label: "Account Status",
                value: "Active",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {item.label}
                </span>

                <span className="text-xs font-medium text-slate-800 text-right">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Permissions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-800">
            Developer Permissions
          </h3>

          <p className="text-xs text-slate-500 mt-1">
            Access rights available for your account
          </p>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">

          {permissions.map((permission, i) => (
            <div
              key={i}
              className={`rounded-xl border p-3 transition-all ${
                permission.allowed
                  ? "bg-emerald-50 border-emerald-100"
                  : "bg-slate-50 border-slate-200 opacity-70"
              }`}
            >
              <div className="flex items-start gap-3">

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    permission.allowed
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-300 text-white"
                  }`}
                >
                  {permission.allowed ? (
                    <Icon.Check />
                  ) : (
                    <Icon.X />
                  )}
                </div>

                <div className="min-w-0">

                  <p className="text-xs font-semibold text-slate-800">
                    {permission.label}
                  </p>

                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {permission.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Quick Access */}
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <h3 className="text-sm font-bold text-slate-800">
          Developer Access Points
        </h3>

        <p className="text-xs text-slate-500 mt-1">
          Core features available inside the dashboard
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">

        {[
          "View Assigned Projects",
          "View Assigned Tasks",
          "Create Personal Tasks",
          "Update Task Status",
          "Submit Work Progress",
          "Add Task Comments",
          "Track Sprint Tasks",
          "View Performance Reports",
          "Access Notifications",
        ].map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 hover:bg-slate-100 transition"
          >
            <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-bold shrink-0">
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
