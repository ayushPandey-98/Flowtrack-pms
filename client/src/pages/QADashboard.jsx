import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/NotificationBell";
import { API } from "../services/api";

import TaskViewModal from "../components/TaskViewModal";
import CreateTaskModal from "../components/CreateTaskModal";
import SprintPage from "./SprintPage";
import ProjectPage from "./ProjectPage";
import { BugDetailModal } from "../components/BugComponents";
import { toast } from "sonner";
import RoleSettingsView from "../components/RoleAccess/RoleSettingsView";
import {
  getRoleKeyFromUser,
  ROLE_SETTINGS_CONFIG,
} from "../data/roleSettingsConfig";
import Icons from "../components/Icons";
import ReportsPage from "./ReportsPage";

// ── Severity config ───────────────────────────────────────────────────────────
const SEVERITY = {
  CRITICAL: {
    label: "Critical",
    bar: "bg-red-600",
    badge: "bg-red-50 text-red-700 border-red-200",
    accent: "border-red-500",
    bg: "bg-red-50",
  },
  HIGH: {
    label: "High",
    bar: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700 border-orange-200",
    accent: "border-orange-400",
    bg: "bg-orange-50",
  },
  MEDIUM: {
    label: "Medium",
    bar: "bg-amber-400",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    accent: "border-amber-400",
    bg: "bg-amber-50",
  },
  LOW: {
    label: "Low",
    bar: "bg-green-500",
    badge: "bg-green-50 text-green-700 border-green-200",
    accent: "border-green-400",
    bg: "bg-green-50",
  },
};

const STATUS_STYLES = {
  OPEN: "bg-red-50 text-red-700 border border-red-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border border-blue-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  WONT_FIX: "bg-slate-100 text-slate-600 border border-slate-200",
};

function getTaskPriorityVariant(p) {
  return { High: "high", Medium: "medium", Low: "low" }[p] || "default";
}
const normalizeStatus = (status = "") => {
  return String(status || "")
    .replace(/\s+/g, "_")
    .trim()
    .toUpperCase();
};
function TaskStatusSelect({ value, onChange, task, user }) {
  const normalizedValue = value?.toString()?.trim()?.toUpperCase();

  // QA self-created task
  const isSelfCreated =
    task?.createdBy?._id?.toString() === user?._id?.toString() ||
    task?.createdBy?.toString() === user?._id?.toString();

  // Self-created QA tasks can access QA_TESTING
  const options = isSelfCreated
    ? ["TODO", "IN_PROGRESS", "QA_TESTING", "DONE"]
    : ["TODO", "IN_PROGRESS", "QA_TESTING", "DONE"];

  return (
    <div className="relative w-full min-w-[120px]">
      <div className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2">
        <div
          className={`h-2 w-2 rounded-full ${
            normalizedValue === "DONE"
              ? "bg-emerald-500"
              : normalizedValue === "IN_PROGRESS"
                ? "bg-blue-500"
                : normalizedValue === "QA_TESTING"
                  ? "bg-purple-500"
                  : "bg-slate-400"
          }`}
        />
      </div>

      <select
        value={normalizeStatus(normalizedValue)}
        onChange={(e) => onChange(normalizeStatus(e.target.value))}
        className={`
          h-8 w-full appearance-none rounded-xl border
          pl-6 pr-7 text-[11px] font-semibold
          transition-all focus:outline-none
          focus:ring-2 focus:ring-slate-200
          cursor-pointer

          ${
            normalizedValue === "DONE"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : normalizedValue === "IN_PROGRESS"
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : normalizedValue === "QA_TESTING"
                  ? "border-purple-200 bg-purple-50 text-purple-700"
                  : "border-slate-200 bg-slate-50 text-slate-600"
          }
        `}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt === "IN_PROGRESS"
              ? "In Progress"
              : opt === "QA_TESTING"
                ? "QA Testing"
                : opt === "TODO"
                  ? "Todo"
                  : "Done"}
          </option>
        ))}
      </select>
    </div>
  );
}

function TaskBadge({ label, variant }) {
  const s = {
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    overdue: "bg-red-100 text-red-700 border border-red-200",
    default: "bg-slate-50 text-slate-600 border border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${s[variant] || s.default}`}
    >
      {label}
    </span>
  );
}

function DonutChart({ completed, total }) {
  const ratio = total > 0 ? completed / total : 0;
  return (
    <div className="relative w-32 h-32 mx-auto">
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <path
          d="M18 2.0845a15.9155 15.9155 0 1 1 0 31.831"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="3"
        />
        <path
          d="M18 2.0845a15.9155 15.9155 0 1 1 0 31.831"
          fill="none"
          stroke="#0f172a"
          strokeWidth="3"
          strokeDasharray={`${Math.round(ratio * 100)}, 100`}
          strokeLinecap="round"
          transform="rotate(-90 18 18)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-bold text-slate-900">
          {Math.round(ratio * 100)}%
        </span>
        <span className="text-[11px] text-slate-500">Done</span>
      </div>
    </div>
  );
}

// ── Bug StatusSelect (unchanged) ────────────────────────────────────────────
function StatusSelect({ value, onChange }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`text-[11px] font-semibold border rounded px-2 py-1 pr-6 cursor-pointer focus:outline-none appearance-none ${STATUS_STYLES[value] || STATUS_STYLES.OPEN}`}
        style={{ backgroundImage: "none" }}
      >
        <option value="OPEN">Open</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="RESOLVED">Resolved</option>
        <option value="WONT_FIX">Won't Fix</option>
      </select>
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-60">
        <Icons.ChevronDown />
      </div>
    </div>
  );
}

// ── Field wrapper ─────────────────────────────────────────────────────────────
function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition";

// ─────────────────────────────────────────────────────────────────────────────
export default function QADashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [tasks, setTasks] = useState([]);
  const [taskLoading, setTaskLoading] = useState(false);
  const [taskSearch, setTaskSearch] = useState("");
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    projectId: "",
    priority: "Medium",
    dueDate: "",
    status: "TODO",
  });
  const [filterTaskStatus, setFilterTaskStatus] = useState("ALL");
  const [filterPriority, setFilterPriority] = useState("ALL");

  const [newBug, setNewBug] = useState({
    title: "",
    description: "",
    severity: "MEDIUM",
    status: "OPEN",
    attachments: [],
  });

  const [projects, setProjects] = useState([]);
  const [userProjects, setUserProjects] = useState([]);

  // Task modal states
  const [showViewModal, setShowViewModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetails, setTaskDetails] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [newTaskComment, setNewTaskComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Bug detail modal state
  const [selectedBug, setSelectedBug] = useState(null);
  const [showBugModal, setShowBugModal] = useState(false);

  useEffect(() => {
    window.history.replaceState(null, "", window.location.href);
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await API.get("/projects");

      const projectData =
        res.data?.data || (Array.isArray(res.data) ? res.data : []);

      setProjects(projectData);

      // Filter projects where user is a team member
      const userAssignedProjects = projectData.filter((project) =>
        project.teamMembers?.some(
          (member) =>
            (typeof member === "object" ? member._id : member) === user?._id,
        ),
      );
      setUserProjects(userAssignedProjects);
    } catch {
      setProjects([]);
      setUserProjects([]);
    }
  };
  const fetchTasks = async () => {
    try {
      setTaskLoading(true);

      const res = await API.get("/tasks/qa");
      const qaTasks = Array.isArray(res?.data?.data) ? res.data.data : [];
      setTasks(
        qaTasks.map((task) => ({
          ...task,
          status: normalizeStatus(task.status),
        })),
      );
    } catch {
      setTasks([]);
    } finally {
      setTaskLoading(false);
    }
  };

  // Task modal functions
  const fetchTaskDetails = async (taskId) => {
    try {
      setTaskLoading(true);
      const response = await API.get(`/tasks/${taskId}`);
      const task = response.data.data || response.data;
      setTaskDetails(task);
      setTaskComments(task.comments || []);
    } catch (error) {
      console.error("Error fetching task details:", error);
    } finally {
      setTaskLoading(false);
    }
  };

  const handleViewTask = async (task) => {
    setSelectedTask(task);
    await fetchTaskDetails(task._id);
    setShowViewModal(true);
  };

  const handleAddTaskComment = async () => {
    if (!newTaskComment.trim()) return;
    try {
      setCommentLoading(true);
      const response = await API.post(`/tasks/${selectedTask._id}/comments`, {
        text: newTaskComment.trim(),
      });
      setTaskComments(response.data.data || response.data.comments || []);
      setNewTaskComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    } finally {
      setCommentLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchTasks();
    fetchBugs();
  }, []);

  const fetchBugs = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/bugs");

      const bugData =
        res.data?.data ||
        res.data?.bugs ||
        (Array.isArray(res.data) ? res.data : []);

      setBugs(Array.isArray(bugData) ? bugData : []);
    } catch (error) {
      console.error("Fetch bugs error:", error);
      setBugs([]);
      setError("Failed to load bugs");
    } finally {
      setLoading(false);
    }
  };
  const handleReportBug = async (e) => {
    e.preventDefault();

    if (!newBug.title.trim() || !newBug.taskId) {
      setError("Bug title and related task are required");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // attachments: [{fileName,fileSize,mimeType,contentBase64,url,uploadedAt}] (optional)
      const res = await API.post("/bugs", {
        title: newBug.title,
        description: newBug.description,
        severity: newBug.severity,
        status: newBug.status,
        taskId: newBug.taskId,
        reportedBy: user?._id,
        attachments: Array.isArray(newBug.attachments)
          ? newBug.attachments
          : undefined,
      });

      const created = res.data?.data || res.data;

      if (created?._id) {
        setBugs((prev) => [created, ...(Array.isArray(prev) ? prev : [])]);
      } else {
        await fetchBugs();
      }

      setNewBug({
        title: "",
        description: "",
        severity: "MEDIUM",
        status: "OPEN",
        taskId: "",
        attachments: [],
      });

      setShowForm(false);
    } catch (error) {
      setError("Failed to report bug. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (bugId, newStatus) => {
    try {
      const payload = { status: newStatus };

      // If bug.status update is blocked due to missing reporterId in some responses,
      // include the current bug payload fields for safer server-side permission checks.
      // (No harm if server ignores extra fields.)
      const bug = bugs.find((b) => b._id === bugId);
      if (bug?._id) {
        payload.title = bug.title;
        payload.description = bug.description;
        payload.severity = bug.severity;
        payload.attachments = bug.attachments;
      }

      await API.put(`/bugs/${bugId}`, payload);

      setBugs((prev) =>
        prev.map((b) => (b._id === bugId ? { ...b, status: newStatus } : b)),
      );
    } catch {
      setError("Failed to update bug status");
    }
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
  const counts = {
    total: bugs.length,
    totalproject: projects.length,
    open: bugs.filter((b) => b.status === "OPEN").length,
    progress: bugs.filter((b) => b.status === "IN_PROGRESS").length,
    resolved: bugs.filter((b) => b.status === "RESOLVED").length,
    critical: bugs.filter((b) => b.severity === "CRITICAL").length,
    high: bugs.filter((b) => b.severity === "HIGH").length,
  };

  const normalizeStatus = (status = "") => {
    return String(status || "")
      .replace(/\s+/g, "_")
      .trim()
      .toUpperCase();
  };

  const taskCounts = {
    total: tasks.length,

    todo: tasks.filter((t) => normalizeStatus(t.status) === "TODO").length,

    inProgress: tasks.filter((t) => normalizeStatus(t.status) === "IN_PROGRESS")
      .length,

    done: tasks.filter((t) => normalizeStatus(t.status) === "DONE").length,

    overdue: tasks.filter((t) => {
      if (!t.dueDate) return false;

      const dueDate = new Date(t.dueDate);

      return dueDate < new Date() && normalizeStatus(t.status) !== "DONE";
    }).length,
  };

  const taskPriorityCounts = {
    high: tasks.filter((t) => t.priority === "High").length,
    medium: tasks.filter((t) => t.priority === "Medium").length,
    low: tasks.filter((t) => t.priority === "Low").length,
  };

  const filtered = bugs.filter((b) => {
    if (filterSeverity !== "ALL" && b.severity !== filterSeverity) return false;
    if (filterStatus !== "ALL" && b.status !== filterStatus) return false;
    return true;
  });

  // 👇 Task filtering & analytics
  const filteredTasks = tasks.filter((task) => {
    /* Status Filter */
    if (
      filterTaskStatus !== "ALL" &&
      normalizeStatus(task.status) !== normalizeStatus(filterTaskStatus)
    ) {
      return false;
    }

    /* Priority Filter */
    if (filterPriority !== "ALL" && task.priority !== filterPriority) {
      return false;
    }

    /* Search */
    if (taskSearch.trim()) {
      const query = taskSearch.toLowerCase();

      const projectName =
        typeof task.projectId === "object"
          ? task.projectId?.name || ""
          : typeof task.project === "object"
            ? task.project?.name || ""
            : "";

      const title = task.title?.toLowerCase() || "";

      const description = task.description?.toLowerCase() || "";

      const project = projectName.toLowerCase();

      const assignees =
        task.assignees
          ?.map((a) => (typeof a === "object" ? a.name : ""))
          .join(" ")
          .toLowerCase() || "";

      const createdBy =
        typeof task.createdBy === "object"
          ? task.createdBy?.name?.toLowerCase() || ""
          : "";

      const matches =
        title.includes(query) ||
        description.includes(query) ||
        project.includes(query) ||
        assignees.includes(query) ||
        createdBy.includes(query);

      if (!matches) {
        return false;
      }
    }

    return true;
  });

  const handleAddTask = async (e) => {
    e.preventDefault();

    // Validation
    if (!newTask.title?.trim() || !newTask.projectId || !newTask.dueDate) {
      setTaskError("Title, project, and due date are required");
      return;
    }

    setAddingTask(true);
    setTaskError("");

    try {
      // Clean payload
      const payload = {
        title: newTask.title.trim(),

        description: newTask.description?.trim() || "",

        projectId: newTask.projectId,

        priority: newTask.priority || "Medium",

        dueDate: newTask.dueDate,

        // Always normalize status
        status: newTask.status?.toString()?.trim()?.toUpperCase() || "TODO",
      };

      const res = await API.post("/tasks", payload);

      const created = res.data?.data || res.data;

      // Update UI immediately
      setTasks((prev) => [created, ...prev]);

      // Reset form
      setNewTask({
        title: "",
        description: "",
        projectId: "",
        priority: "Medium",
        dueDate: "",
        status: "TODO",
      });

      setShowTaskForm(false);

      toast.success("Task created successfully");
    } catch (err) {
      console.error("CREATE TASK ERROR:", err);

      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to create task";

      setTaskError(message);

      toast.error(message);
    } finally {
      setAddingTask(false);
    }
  };
  const handleUpdateTaskStatus = async (taskId, status) => {
    try {
      await API.put(`/tasks/${taskId}`, {
        status,
      });

      // Refresh from server so DONE tasks remain visible on QA dashboard
      // (server now returns QA_TESTING + DONE tasks).
      await fetchTasks();

      toast.success("Task updated");
    } catch (err) {
      console.error("STATUS UPDATE ERROR:", err);

      toast.error(err?.response?.data?.message || "Failed to update task");
    }
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", Ic: Icons.Dashboard },
    { id: "projects", label: "Projects", Ic: Icons.Projects },
    { id: "tasks", label: "My Tasks", Ic: Icons.Tasks },
    { id: "sprints", label: "Sprints", Ic: Icons.SprintBoardIcon },
    { id: "bugs", label: "Bug Reports", Ic: Icons.Bug },
    { id: "reports", label: "Reports", Ic: Icons.Reports },
    { id: "settings", label: "Settings", Ic: Icons.Settings },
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
                  QA Portal
                </p>
                {/* <p className="text-slate-400 text-[10px] mt-1">QA Portal</p> */}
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
            <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center shrink-0">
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
                {Ic ? <Ic /> : <span className="text-red-500">Missing</span>}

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
              {activeTab === "dashboard" && "QA Overview"}

              {activeTab === "bugs" && "Bug Reports"}
              {activeTab === "projects" && "My Projects"}

              {activeTab === "settings" && "Access & Permissions"}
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
              <Icons.User />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-purple-600 font-semibold">QA Engineer</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg text-xs mb-4">
              <Icons.Alert />
              {error}
              <button onClick={() => setError("")} className="ml-auto">
                <Icons.X />
              </button>
            </div>
          )}

          {/* ── DASHBOARD ──────────────────────────────────────────────── */}

          {activeTab === "dashboard" && (
            <div
              className="space-y-4 max-w-6xl"
              style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
            >
              {/* ── Metric cards ──────────────────────────────────────────────── */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    label: "Assigned Projects",
                    value: counts.totalproject,
                    sub: "overall projects",
                    Icon: Icons.Folder,
                    dark: true,
                  },
                  {
                    label: "Total Bugs",
                    value: counts.total,
                    sub: "reported bugs",
                    Icon: Icons.Bug,
                    warn: counts.open > 0,
                  },
                  {
                    label: "Total Tasks",
                    value: taskCounts.total,
                    sub: "assigned tasks",
                    Icon: Icons.Tasks,
                  },
                  {
                    label: "Open Issues",
                    value: counts.open + counts.progress,
                    sub: "need attention",
                    Icon: Icons.Alert,
                    warn: counts.open + counts.progress > 0,
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className={`rounded-xl p-4 border shadow-sm ${card.dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p
                        className={`text-[10px] font-bold uppercase tracking-widest ${card.dark ? "text-slate-400" : "text-slate-500"}`}
                      >
                        {card.label}
                      </p>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          card.dark
                            ? "bg-slate-700 text-slate-300"
                            : card.warn
                              ? "bg-red-50 text-red-500"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <card.Icon />
                      </div>
                    </div>
                    <p
                      className={`text-3xl font-bold ${card.dark ? "text-white" : card.warn ? "text-red-600" : "text-slate-900"}`}
                    >
                      {card.value}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${card.dark ? "text-slate-400" : "text-slate-400"}`}
                    >
                      {card.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* ── Charts row ────────────────────────────────────────────────── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Bug Analytics */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                        <Icons.Bug />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Bug Analytics
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {counts.total} total
                    </span>
                  </div>
                  <div className="p-4 space-y-3.5">
                    {[
                      { label: "Open", value: counts.open, color: "#dc2626" },
                      {
                        label: "In Progress",
                        value: counts.progress,
                        color: "#3b82f6",
                      },
                      {
                        label: "Resolved",
                        value: counts.resolved,
                        color: "#059669",
                      },
                      {
                        label: "Won't Fix",
                        value: bugs.filter((b) => b.status === "WONT_FIX")
                          .length,
                        color: "#94a3b8",
                      },
                    ].map((item) => {
                      const pct =
                        counts.total > 0
                          ? Math.round((item.value / counts.total) * 100)
                          : 0;
                      return (
                        <div key={item.label}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <div
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <p className="text-[11px] font-medium text-slate-600">
                                {item.label}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400">
                                {pct}%
                              </span>
                              <span className="text-[11px] font-bold text-slate-800 w-5 text-right">
                                {item.value}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100">
                            <div
                              className="h-1.5 rounded-full transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Task Analytics */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                        <Icons.Tasks />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Task Analytics
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {taskCounts.total} total
                    </span>
                  </div>
                  <div className="p-4 space-y-3.5">
                    {[
                      {
                        label: "Todo",
                        value: tasks.filter(
                          (t) => normalizeStatus(t.status) === "TODO",
                        ).length,
                        color: "#94a3b8",
                      },
                      {
                        label: "In Progress",
                        value: tasks.filter(
                          (t) => normalizeStatus(t.status) === "IN_PROGRESS",
                        ).length,
                        color: "#3b82f6",
                      },
                      {
                        label: "QA Testing",
                        value: tasks.filter(
                          (t) => normalizeStatus(t.status) === "QA_TESTING",
                        ).length,
                        color: "#7c3aed",
                      },
                      {
                        label: "Done",
                        value: tasks.filter(
                          (t) => normalizeStatus(t.status) === "DONE",
                        ).length,
                        color: "#059669",
                      },
                    ].map((item) => {
                      const pct =
                        taskCounts.total > 0
                          ? Math.round((item.value / taskCounts.total) * 100)
                          : 0;
                      return (
                        <div key={item.label}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <div
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <p className="text-[11px] font-medium text-slate-600">
                                {item.label}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400">
                                {pct}%
                              </span>
                              <span className="text-[11px] font-bold text-slate-800 w-5 text-right">
                                {item.value}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100">
                            <div
                              className="h-1.5 rounded-full transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ── Severity + Priority ───────────────────────────────────────── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Bugs by Severity */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                      <Icons.Alert />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      Bugs by Severity
                    </p>
                  </div>
                  <div className="p-4 space-y-2">
                    {Object.entries(SEVERITY).map(([key, cfg]) => {
                      const count = bugs.filter(
                        (b) => b.severity === key,
                      ).length;
                      const pct =
                        counts.total > 0
                          ? Math.round((count / counts.total) * 100)
                          : 0;
                      const dotColor =
                        {
                          CRITICAL: "#dc2626",
                          HIGH: "#ea580c",
                          MEDIUM: "#f59e0b",
                          LOW: "#22c55e",
                        }[key] || "#94a3b8";
                      const badgeCls =
                        {
                          CRITICAL: "bg-red-50 text-red-700 border-red-200",
                          HIGH: "bg-orange-50 text-orange-700 border-orange-200",
                          MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
                          LOW: "bg-green-50 text-green-700 border-green-200",
                        }[key] || "bg-slate-50 text-slate-600 border-slate-200";

                      return (
                        <div
                          key={key}
                          className="flex items-center gap-3 px-3 py-2.5 border border-slate-100 rounded-xl bg-slate-50/60 hover:bg-slate-50 transition"
                        >
                          <div
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeCls}`}
                          >
                            {cfg.label}
                          </span>
                          <div className="flex-1 bg-slate-200 rounded-full h-1.5 mx-1">
                            <div
                              className="h-1.5 rounded-full transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: dotColor,
                              }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 w-6 text-right">
                            {pct}%
                          </span>
                          <span className="text-xs font-bold text-slate-800 w-5 text-right">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tasks by Priority */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                      <Icons.Tasks />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      Tasks by Priority
                    </p>
                  </div>
                  <div className="p-4 space-y-2">
                    {[
                      {
                        key: "High",
                        dotColor: "#dc2626",
                        badge: "bg-red-50 text-red-700 border-red-200",
                      },
                      {
                        key: "Medium",
                        dotColor: "#f59e0b",
                        badge: "bg-amber-50 text-amber-700 border-amber-200",
                      },
                      {
                        key: "Low",
                        dotColor: "#22c55e",
                        badge: "bg-green-50 text-green-700 border-green-200",
                      },
                    ].map(({ key, dotColor, badge }) => {
                      const count = tasks.filter(
                        (t) =>
                          t.priority === key ||
                          t.priority === key.toUpperCase(),
                      ).length;
                      const pct =
                        taskCounts.total > 0
                          ? Math.round((count / taskCounts.total) * 100)
                          : 0;
                      return (
                        <div
                          key={key}
                          className="flex items-center gap-3 px-3 py-2.5 border border-slate-100 rounded-xl bg-slate-50/60 hover:bg-slate-50 transition"
                        >
                          <div
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badge}`}
                          >
                            {key}
                          </span>
                          <div className="flex-1 bg-slate-200 rounded-full h-1.5 mx-1">
                            <div
                              className="h-1.5 rounded-full transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: dotColor,
                              }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 w-6 text-right">
                            {pct}%
                          </span>
                          <span className="text-xs font-bold text-slate-800 w-5 text-right">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ── Recent data ───────────────────────────────────────────────── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Recent Bugs */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                        <Icons.Bug />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Recent Bugs
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("bugs")}
                      className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 transition"
                    >
                      View all →
                    </button>
                  </div>

                  {loading ? (
                    <div className="flex items-center justify-center py-10">
                      <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
                    </div>
                  ) : bugs.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No bugs yet
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {bugs.slice(0, 5).map((bug) => {
                        const sevColor =
                          {
                            CRITICAL: "#dc2626",
                            HIGH: "#ea580c",
                            MEDIUM: "#f59e0b",
                            LOW: "#22c55e",
                          }[bug.severity] || "#94a3b8";
                        const statusBadge =
                          {
                            OPEN: "bg-red-50 text-red-700 border-red-200",
                            IN_PROGRESS:
                              "bg-blue-50 text-blue-700 border-blue-200",
                            RESOLVED:
                              "bg-emerald-50 text-emerald-700 border-emerald-200",
                            WONT_FIX:
                              "bg-slate-100 text-slate-600 border-slate-200",
                          }[bug.status] ||
                          "bg-slate-100 text-slate-600 border-slate-200";
                        return (
                          <div
                            key={bug._id}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition group"
                          >
                            <div
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: sevColor }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {bug.title}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {bug.createdAt
                                  ? new Date(bug.createdAt).toLocaleDateString(
                                      "en-US",
                                      { month: "short", day: "numeric" },
                                    )
                                  : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadge}`}
                              >
                                {bug.status?.replace("_", " ")}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 border border-slate-200 bg-slate-50 px-2 py-0.5 rounded">
                                {bug.severity}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Tasks */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center text-white">
                        <Icons.Tasks />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        Recent Tasks
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("tasks")}
                      className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 transition"
                    >
                      View all →
                    </button>
                  </div>

                  {tasks.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No tasks yet
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {tasks.slice(0, 5).map((task) => {
                        const statusDot =
                          normalizeStatus(task.status) === "DONE"
                            ? "bg-emerald-500"
                            : normalizeStatus(task.status) === "IN_PROGRESS"
                              ? "bg-blue-500"
                              : normalizeStatus(task.status) === "QA_TESTING"
                                ? "bg-purple-500"
                                : "bg-slate-300";
                        const priorityBadge =
                          {
                            High: "bg-red-50 text-red-700 border-red-200",
                            Medium:
                              "bg-amber-50 text-amber-700 border-amber-200",
                            Low: "bg-green-50 text-green-700 border-green-200",
                          }[task.priority] ||
                          "bg-slate-100 text-slate-600 border-slate-200";
                        const statusBadge =
                          normalizeStatus(task.status) === "DONE"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : normalizeStatus(task.status) === "IN_PROGRESS"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : normalizeStatus(task.status) === "QA_TESTING"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-slate-50 text-slate-600 border-slate-200";
                        return (
                          <div
                            key={task._id}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition"
                          >
                            <div
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot}`}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {task.title}
                              </p>
                              {task.dueDate && (
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  Due{" "}
                                  {new Date(task.dueDate).toLocaleDateString(
                                    "en-US",
                                    { month: "short", day: "numeric" },
                                  )}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadge}`}
                              >
                                {task.status?.replace(/_/g, " ")}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${priorityBadge}`}
                              >
                                {task.priority}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* ── BUG REPORTS ────────────────────────────────────────────── */}
          {activeTab === "bugs" && (
            <div className="max-w-5xl space-y-4">
              {/* Header row */}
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
                    className="flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-50 transition"
                  >
                    <Icons.Refresh />
                    Refresh
                  </button>
                  <button
                    onClick={() => setShowForm((v) => !v)}
                    className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                  >
                    <Icons.Plus />
                    Report Bug
                  </button>
                </div>
              </div>

              {/* Report form */}
              {showForm && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        Report New Bug
                      </p>

                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Create and assign a bug report
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setError("");
                      }}
                      className="
          rounded-lg p-1.5 text-slate-400
          transition hover:bg-slate-200
          hover:text-slate-700
        "
                    >
                      <Icons.X />
                    </button>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleReportBug} className="space-y-4 p-4">
                    {/* Top Grid */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 items-start">
                      {/* Title */}
                      <Field label="Bug Title" required>
                        <input
                          type="text"
                          className={inputCls}
                          placeholder="e.g. Login button broken on mobile"
                          value={newBug.title}
                          onChange={(e) =>
                            setNewBug({
                              ...newBug,
                              title: e.target.value,
                            })
                          }
                          required
                        />
                      </Field>

                      {/* Severity */}
                      <Field label="Severity">
                        <div className="relative">
                          <select
                            className={`
                ${inputCls}
                ${
                  newBug.severity === "CRITICAL"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : newBug.severity === "HIGH"
                      ? "border-orange-200 bg-orange-50 text-orange-700"
                      : newBug.severity === "MEDIUM"
                        ? "border-yellow-200 bg-yellow-50 text-yellow-700"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                }
              `}
                            value={newBug.severity}
                            onChange={(e) =>
                              setNewBug({
                                ...newBug,
                                severity: e.target.value,
                              })
                            }
                          >
                            <option value="LOW">Low</option>

                            <option value="MEDIUM">Medium</option>

                            <option value="HIGH">High</option>

                            <option value="CRITICAL">Critical</option>
                          </select>
                        </div>
                      </Field>

                      {/* Description */}
                      <div className="col-span-2">
                        <Field label="Description">
                          <div className="relative">
                            <textarea
                              rows="3"
                              className="
                  w-full resize-none rounded-xl
                  border border-slate-200 bg-white
                  px-3 py-2.5 text-[13px]
                  text-slate-700 leading-5
                  placeholder:text-slate-400
                  focus:outline-none focus:ring-2
                  focus:ring-slate-100
                  focus:border-slate-300
                "
                              placeholder="Steps to reproduce, expected vs actual behavior..."
                              value={newBug.description}
                              onChange={(e) =>
                                setNewBug({
                                  ...newBug,
                                  description: e.target.value,
                                })
                              }
                            />

                            <div className="absolute bottom-2 right-3 text-[10px] text-slate-400">
                              {newBug.description?.length}
                              /500
                            </div>
                          </div>
                        </Field>
                      </div>

                      {/* Status */}
                      <Field label="Status" required>
                        <div className="relative">
                          {/* Dot */}
                          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                            <div
                              className={`h-2 w-2 rounded-full ${
                                newBug.status === "RESOLVED"
                                  ? "bg-emerald-500"
                                  : newBug.status === "IN_PROGRESS"
                                    ? "bg-blue-500"
                                    : newBug.status === "WONT_FIX"
                                      ? "bg-slate-500"
                                      : "bg-red-500"
                              }`}
                            />
                          </div>

                          <select
                            className={`
                h-9 w-full appearance-none rounded-xl border
                pl-8 pr-8 text-[12px] font-semibold
                focus:outline-none focus:ring-2
                focus:ring-slate-100

                ${
                  newBug.status === "RESOLVED"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : newBug.status === "IN_PROGRESS"
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : newBug.status === "WONT_FIX"
                        ? "border-slate-200 bg-slate-100 text-slate-700"
                        : "border-red-200 bg-red-50 text-red-700"
                }
              `}
                            value={newBug.status}
                            onChange={(e) =>
                              setNewBug({
                                ...newBug,
                                status: e.target.value,
                              })
                            }
                            required
                          >
                            <option value="OPEN">Open</option>

                            <option value="IN_PROGRESS">In Progress</option>

                            <option value="RESOLVED">Resolved</option>

                            <option value="WONT_FIX">Won't Fix</option>
                          </select>
                        </div>
                      </Field>
                      {/* Attachment */}
                      <Field label="Attachments">
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3">
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            className="
                w-full text-[11px] text-slate-600
                file:mr-3 file:rounded-lg
                file:border-0 file:bg-slate-900
                file:px-3 file:py-2
                file:text-[11px]
                file:font-semibold
                file:text-white
                hover:file:bg-slate-800
              "
                            multiple
                            onChange={async (e) => {
                              const files = Array.from(e.target.files || []);

                              if (!files.length) {
                                setNewBug((prev) => ({
                                  ...prev,
                                  attachments: [],
                                }));

                                return;
                              }

                              const allowed = new Set([
                                ".xlsx",
                                ".xls",
                                ".csv",
                              ]);

                              const bad = files.filter((f) => {
                                const dot = f.name.lastIndexOf(".");

                                const ext =
                                  dot >= 0
                                    ? f.name.slice(dot).toLowerCase()
                                    : "";

                                return !allowed.has(ext);
                              });

                              if (bad.length) {
                                setError("Only Excel files are allowed");

                                return;
                              }

                              setError("");

                              const toBase64 = (file) =>
                                new Promise((resolve, reject) => {
                                  const reader = new FileReader();

                                  reader.onload = () => resolve(reader.result);

                                  reader.onerror = reject;

                                  reader.readAsDataURL(file);
                                });

                              const attachments = await Promise.all(
                                files.map(async (file) => {
                                  const dataUrl = await toBase64(file);

                                  return {
                                    fileName: file.name,
                                    fileSize: file.size,
                                    mimeType: file.type || "",
                                    contentBase64: dataUrl,
                                  };
                                }),
                              );

                              setNewBug((prev) => ({
                                ...prev,
                                attachments,
                              }));
                            }}
                          />

                          <p className="mt-2 text-[10px] text-slate-400">
                            Supported: .xlsx, .xls, .csv
                          </p>
                        </div>
                      </Field>
                    </div>
                    {/* Related Task */}
                    <Field label="Related Task" required>
                      <div className="space-y-2">
                        {/* Search */}
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search task..."
                            value={taskSearch}
                            onChange={(e) => setTaskSearch(e.target.value)}
                            className="
                  h-9 w-full rounded-xl border
                  border-slate-200 bg-white
                  pl-9 pr-3 text-[12px]
                  text-slate-700
                  placeholder:text-slate-400
                  focus:outline-none
                  focus:ring-2 focus:ring-slate-100
                  focus:border-slate-300
                "
                          />

                          <svg
                            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                          </svg>
                        </div>

                        {/* Task List */}
                        <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                          {tasks
                            .filter((task) => {
                              if (!taskSearch.trim()) return true;

                              const q = taskSearch.toLowerCase();

                              return (
                                task.title?.toLowerCase().includes(q) ||
                                task.status?.toLowerCase().includes(q)
                              );
                            })
                            .map((task) => (
                              <label
                                key={task._id}
                                className={`
                      flex cursor-pointer
                      items-start gap-3 px-3 py-2
                      transition hover:bg-slate-50

                      ${newBug.taskId === task._id ? "bg-slate-50" : ""}
                    `}
                              >
                                <input
                                  type="radio"
                                  name="taskId"
                                  checked={newBug.taskId === task._id}
                                  onChange={() =>
                                    setNewBug({
                                      ...newBug,
                                      taskId: task._id,
                                    })
                                  }
                                  className="mt-1"
                                />

                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-[12px] font-semibold text-slate-800">
                                    {task.title}
                                  </p>

                                  <div className="mt-1 flex items-center gap-2">
                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600">
                                      {task.status}
                                    </span>

                                    {task.priority && (
                                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-semibold text-red-600">
                                        {task.priority}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </label>
                            ))}
                        </div>
                      </div>
                    </Field>

                    {/* Error */}
                    {error && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                        <p className="text-[11px] font-medium text-red-600">
                          {error}
                        </p>
                      </div>
                    )}
                    {/* Footer */}
                    <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                      {/* Cancel */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          setError("");
                        }}
                        className="
      inline-flex h-8 items-center justify-center
      rounded-lg border border-slate-200
      bg-slate-100 px-3
      text-[11px] font-semibold text-slate-600
      transition hover:bg-slate-200
    "
                      >
                        Cancel
                      </button>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="
      inline-flex h-8 items-center justify-center gap-1.5
      rounded-lg bg-slate-900 px-3.5
      text-[11px] font-semibold text-white
      transition hover:bg-slate-800
      disabled:opacity-60
    "
                      >
                        {submitting ? (
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                          <Icons.Bug />
                        )}

                        {submitting ? "Submitting..." : "Submit Bug"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Filters */}
              {!loading && bugs.length > 0 && (
                <div className="flex items-center gap-3">
                  <select
                    className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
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
                    className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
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
                      className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700 transition"
                    >
                      <Icons.X />
                      Clear
                    </button>
                  )}
                  <span className="ml-auto text-[11px] text-slate-400">
                    {filtered.length} result{filtered.length !== 1 ? "s" : ""}
                  </span>
                </div>
              )}

              {/* Bug list */}
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : bugs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-14 text-center">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                    <Icons.Empty />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    No bugs reported yet
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Great work — the system looks clean!
                  </p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="inline-flex items-center gap-1.5 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
                  >
                    <Icons.Plus />
                    Report First Bug
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <p className="text-sm font-semibold text-slate-600">
                    No bugs match filters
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
                  {filtered.map((bug) => {
                    const sev = SEVERITY[bug.severity] || SEVERITY.MEDIUM;
                    return (
                      <div
                        key={bug._id}
                        className={`bg-white rounded-xl border-l-4 border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow ${sev.accent}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="text-sm font-bold text-slate-800">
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
                              onClick={() => {
                                setSelectedBug(bug);
                                setShowBugModal(true);
                              }}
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
            </div>
          )}
          {/* Sprint */}
          {activeTab === "projects" && <ProjectPage onRefresh={() => {}} />}

          {/* Sprint */}
          {activeTab === "sprints" && <SprintPage />}

          {/* ── MY TASKS TAB ───────────────────────────────────────────────── */}
          {activeTab === "tasks" && (
            <div className="max-w-7xl space-y-1">
              {/* ================================================= */}
              {/* TOP HEADER */}
              {/* ================================================= */}
              <div className="flex items-center justify-between rounded-2xl   px-1 py-1">
                {/* Left */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
                    <Icons.Tasks />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Task Management
                    </h2>

                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {filteredTasks.length} task
                      {filteredTasks.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                {/* Right */}
                <div className="flex items-center gap-2">
                  {/* Refresh */}
                  <button
                    onClick={fetchTasks}
                    disabled={taskLoading}
                    className="flex h-7 items-center gap-1.5 rounded-sm border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                  >
                    <div className={`${taskLoading ? "animate-spin" : ""}`}>
                      <Icons.Refresh />
                    </div>
                    Refresh
                  </button>

                  {/* Create */}
                  {userProjects.length > 0 && (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="flex h-7 items-center gap-1.5 rounded-sm bg-slate-900 px-2 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Icons.Plus />
                      Create Task
                    </button>
                  )}
                </div>
              </div>
              {/* Summary Cards */}
              <div className="mt-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {[
                  {
                    label: "Total",
                    value: tasks.length,
                    icon: <Icons.Tasks />,
                    bg: "bg-slate-900",
                    text: "text-white",

                    iconBg: "bg-white/10",
                  },

                  {
                    label: "Todo",
                    value: tasks.filter(
                      (t) => normalizeStatus(t.status) === "TODO",
                    ).length,
                    icon: <Icons.Alert />,
                    bg: "bg-slate-50",
                    text: "text-slate-800",

                    iconBg: "bg-slate-200",
                  },

                  {
                    label: "Progress",
                    value: tasks.filter(
                      (t) => normalizeStatus(t.status) === "IN_PROGRESS",
                    ).length,
                    icon: <Icons.Refresh />,
                    bg: "bg-blue-50",
                    text: "text-blue-700",

                    iconBg: "bg-blue-100",
                  },

                  {
                    label: "QA",
                    value: tasks.filter(
                      (t) => normalizeStatus(t.status) === "QA_TESTING",
                    ).length,
                    icon: <Icons.Edit />,
                    bg: "bg-purple-50",
                    text: "text-purple-700",

                    iconBg: "bg-purple-100",
                  },

                  {
                    label: "Done",
                    value: tasks.filter(
                      (t) => normalizeStatus(t.status) === "DONE",
                    ).length,
                    icon: <Icons.Check />,
                    bg: "bg-emerald-50",
                    text: "text-emerald-700",

                    iconBg: "bg-emerald-100",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`
        ${item.bg} ${item.text}
        rounded-lg border border-slate-200
        px-3 py-2.5
        flex items-center justify-between
        min-w-0
        
        
      `}
                  >
                    {/* Left */}
                    <div className="min-w-0">
                      <p
                        className={`text-[10px] font-bold uppercase tracking-wide ${
                          item.label === "Total"
                            ? "text-slate-300"
                            : "opacity-60"
                        }`}
                      >
                        {item.label}
                      </p>

                      <div className="flex items-end gap-1 mt-1">
                        <h3 className="text-lg font-bold leading-none">
                          {item.value}
                        </h3>

                        <span
                          className={`text-[10px] pb-0.5 ${
                            item.label === "Total"
                              ? "text-slate-400"
                              : "opacity-70"
                          }`}
                        >
                          {item.sub}
                        </span>
                      </div>
                    </div>

                    {/* Right Icon */}
                    <div
                      className={`
          h-8 w-8 rounded-xl
          flex items-center justify-center
          ${item.iconBg}
          shrink-0
        `}
                    >
                      {item.icon}
                    </div>
                  </div>
                ))}
              </div>
              {/* ================================================= */}
              {/* FILTER TOOLBAR */}
              {/* ================================================= */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2">
                {/* Search */}
                <div className="relative min-w-[220px] flex-1">
                  <input
                    type="text"
                    placeholder="Search task, project, user..."
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    className="
        h-9 w-full rounded-xl
        border border-slate-200
        bg-slate-50
        pl-9 pr-3
        text-xs font-medium text-slate-700
        placeholder:text-slate-400
        focus:border-slate-300
        focus:bg-white
        focus:outline-none
      "
                  />

                  <div className="absolute left-3 top-2.5 scale-90 text-slate-400">
                    <Icons.Search />
                  </div>
                </div>

                {/* Status */}
                <select
                  className="
      h-9 min-w-[120px]
      rounded-xl
      border border-slate-200
      bg-slate-50
      px-3
      text-xs font-semibold text-slate-700
      focus:outline-none
      focus:border-slate-300
    "
                  value={filterTaskStatus}
                  onChange={(e) => setFilterTaskStatus(e.target.value)}
                >
                  <option value="ALL">All Status</option>
                  <option value="TODO">Todo</option>
                  <option value="IN_PROGRESS">Progress</option>
                  <option value="QA_TESTING">QA Testing</option>
                  <option value="DONE">Done</option>
                </select>

                {/* Priority */}
                <select
                  className="
      h-9 min-w-[120px]
      rounded-xl
      border border-slate-200
      bg-slate-50
      px-3
      text-xs font-semibold text-slate-700
      focus:outline-none
      focus:border-slate-300
    "
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                >
                  <option value="ALL">All Priority</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>

                {/* Clear */}
                {(filterTaskStatus !== "ALL" ||
                  filterPriority !== "ALL" ||
                  taskSearch) && (
                  <button
                    onClick={() => {
                      setFilterTaskStatus("ALL");
                      setFilterPriority("ALL");
                      setTaskSearch("");
                    }}
                    className="
        flex h-9 items-center gap-1.5
        rounded-xl
        border border-slate-200
        bg-slate-50
        px-3
        text-xs font-semibold text-slate-600
        transition
        hover:bg-slate-100
      "
                  >
                    <div className="scale-75">
                      <Icons.X />
                    </div>
                    Clear
                  </button>
                )}
              </div>

              {/* ================================================= */}
              {/* LOADING */}
              {/* ================================================= */}
              {taskLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-10 shadow-sm">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />

                  <span className="text-xs font-medium text-slate-500">
                    Loading tasks...
                  </span>
                </div>
              ) : filteredTasks.length === 0 ? (
                /* EMPTY */
                <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center shadow-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Icons.Tasks />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-slate-700">
                    No tasks found
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Try changing filters or create a task
                  </p>
                </div>
              ) : (
                /* TABLE */
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] table-fixed">
                      {/* HEADER */}
                      <thead className="border-b border-slate-200 bg-slate-50">
                        <tr>
                          <th className="w-[28%] px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Task
                          </th>

                          <th className="w-[15%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Project
                          </th>

                          <th className="w-[10%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Priority
                          </th>

                          <th className="w-[12%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Created
                          </th>

                          <th className="w-[12%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Due
                          </th>

                          {/* <th className="w-[15%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Assignees
                          </th> */}

                          <th className="w-[15%] px-2 py-2.5 text-left text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Status
                          </th>

                          <th className="w-[8%] px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Actions
                          </th>
                        </tr>
                      </thead>

                      {/* BODY */}
                      <tbody className="divide-y divide-slate-100">
                        {filteredTasks.map((task) => {
                          const today = new Date();

                          today.setHours(0, 0, 0, 0);

                          const dueDate = new Date(task.dueDate);

                          dueDate.setHours(0, 0, 0, 0);

                          const isOverdue =
                            dueDate < today && task.status !== "DONE";

                          const projectNameFromTask =
                            typeof task.projectId === "object"
                              ? task.projectId?.name
                              : typeof task.project === "object"
                                ? task.project?.name
                                : null;

                          const project = projectNameFromTask
                            ? {
                                name: projectNameFromTask,
                              }
                            : projects.find(
                                (p) =>
                                  p._id === task.projectId ||
                                  p._id?.toString() ===
                                    task.projectId?.toString() ||
                                  p._id === task.project ||
                                  p._id?.toString() ===
                                    task.project?.toString(),
                              );

                          const isSelfCreated =
                            task?.createdBy?._id === user?._id ||
                            task?.createdBy === user?._id;

                          return (
                            <tr
                              key={task._id}
                              className="transition hover:bg-slate-50"
                            >
                              {/* TASK */}
                              <td className="px-3 py-3 align-top">
                                <div className="flex items-start gap-2">
                                  {/* Status Dot */}
                                  <div
                                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                      task.status === "DONE"
                                        ? "bg-emerald-500"
                                        : task.status === "IN_PROGRESS"
                                          ? "bg-blue-500"
                                          : task.status === "QA_TESTING"
                                            ? "bg-purple-500"
                                            : "bg-slate-400"
                                    }`}
                                  />

                                  {/* Content */}
                                  <div className="min-w-0 flex-1">
                                    {/* Title */}
                                    <p
                                      className="
          break-words whitespace-normal
          text-[12px] font-semibold
          leading-5 text-slate-800
        "
                                    >
                                      {task.title}
                                    </p>

                                    {/* Description */}
                                    {/* {task.description && (
        <p
          className="
            mt-1 break-words whitespace-normal
            text-[10px] leading-4
            text-slate-400
          "
        >
          {task.description}
        </p>
      )} */}
                                  </div>
                                </div>
                              </td>

                              {/* PROJECT */}
                              <td className="px-2 py-3">
                                <div className="truncate">
                                  <span className="inline-flex max-w-full truncate rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-700">
                                    {project?.name || "No project"}
                                  </span>
                                </div>
                              </td>

                              {/* PRIORITY */}
                              <td className="px-2 py-3">
                                <TaskBadge
                                  label={task.priority}
                                  variant={getTaskPriorityVariant(
                                    task.priority,
                                  )}
                                />
                              </td>

                              {/* CREATED */}
                              <td className="px-2 py-3">
                                <p className="text-[10px] text-slate-500">
                                  {task.createdAt
                                    ? new Date(
                                        task.createdAt,
                                      ).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      })
                                    : "—"}
                                </p>
                              </td>

                              {/* DUE */}
                              <td className="px-2 py-3">
                                <div className="flex flex-col">
                                  <span
                                    className={`text-[10px] font-semibold ${
                                      isOverdue
                                        ? "text-red-600"
                                        : "text-slate-600"
                                    }`}
                                  >
                                    {new Date(task.dueDate).toLocaleDateString(
                                      "en-US",
                                      {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      },
                                    )}
                                  </span>

                                  {isOverdue && (
                                    <span className="mt-0.5 text-[9px] font-medium text-red-400">
                                      Overdue
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* ASSIGNEES */}
                              {/* <td className="px-2 py-3 align-top">
                                <div className="space-y-1">
                                  {(task.assignees || []).length > 0 ? (
                                    (task.assignees || [])
                                      .slice(0, 3)
                                      .map((a, idx) => (
                                        <p
                                          key={idx}
                                          className="text-[10px] text-slate-700 font-medium truncate"
                                        >
                                          {typeof a === "object"
                                            ? a.name || a.email
                                            : a}
                                        </p>
                                      ))
                                  ) : (
                                    <p className="text-[10px] text-slate-400">
                                      Unassigned
                                    </p>
                                  )}
                                  {(task.assignees || []).length > 3 && (
                                    <p className="text-[9px] text-slate-400">
                                      +{(task.assignees || []).length - 3} more
                                    </p>
                                  )}
                                </div>
                              </td> */}

                              {/* STATUS */}
                              <td className="px-2 py-3">
                                <div className="scale-[0.92] origin-left">
                                  <TaskStatusSelect
                                    value={task.status}
                                    onChange={(status) =>
                                      handleUpdateTaskStatus(task._id, status)
                                    }
                                    task={task}
                                    user={user}
                                  />
                                </div>
                              </td>

                              {/* ACTIONS */}
                              <td className="px-2 py-3">
                                <div className="flex items-center justify-center gap-1">
                                  {/* Edit */}
                                  {isSelfCreated && (
                                    <button
                                      onClick={() => {
                                        setSelectedTask(task);

                                        setShowCreateModal(true);
                                      }}
                                      className="
                        flex h-7 w-7 items-center justify-center
                        rounded-lg border border-slate-200
                        bg-white text-slate-500
                        transition hover:bg-slate-100
                        hover:text-slate-800
                      "
                                    >
                                      <Icons.Edit />
                                    </button>
                                  )}

                                  {/* View */}
                                  <button
                                    onClick={() => handleViewTask(task)}
                                    className="
                      flex h-7 w-7 items-center justify-center
                      rounded-lg border border-slate-200
                      bg-white text-slate-500
                      transition hover:bg-slate-100
                      hover:text-slate-800
                    "
                                  >
                                    <Icons.Eye />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── TASK MODAL ───────────────────────────────────────────────── */}
          <TaskViewModal
            isOpen={showViewModal}
            onClose={() => {
              setShowViewModal(false);
              setSelectedTask(null);
              setTaskDetails(null);
              setTaskComments([]);
              setNewTaskComment("");
            }}
            selectedTask={selectedTask || taskDetails}
            projects={projects}
            employees={[]}
            comments={taskComments}
            onAddComment={handleAddTaskComment}
            newComment={newTaskComment}
            onNewCommentChange={setNewTaskComment}
            isLoading={taskLoading || commentLoading}
            getProjectName={(project) => {
              // populated object
              if (typeof project === "object" && project?.name) {
                return project.name;
              }

              // normal objectId
              return (
                projects.find((p) => p._id?.toString() === project?.toString())
                  ?.name || "Unknown Project"
              );
            }}
            getAssigneeName={(a) => (typeof a === "object" ? a.name : "User")}
          />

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

          {/* ── REPORTS TAB (moved to ReportsPage.jsx) ───────────────────────── */}
          {activeTab === "reports" && (
            <ReportsPage
              metrics={null}
              projects={userProjects}
              tasks={tasks}
              bugs={bugs}
            />
          )}

          {/* ── ACCESS & SETTINGS ──────────────────────────────────────── */}
          {activeTab === "settings" && (
            <div className="max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Shared Access Control UI */}
              <div className="lg:col-span-2">
                <RoleSettingsView
                  user={user}
                  roleConfig={ROLE_SETTINGS_CONFIG[getRoleKeyFromUser(user)]}
                />
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Import TaskViewModal */}
      {false && <TaskViewModal />}
    </div>
  );
}
