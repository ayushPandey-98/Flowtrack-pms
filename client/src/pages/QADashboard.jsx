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
  Folder: () => (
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

  File: () => (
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  Report: () => (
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
      <path d="M4 4h16v16H4z" />
      <path d="M7 16V8" />
      <path d="M12 16V11" />
      <path d="M17 16V13" />
    </svg>
  ),
  Eye: () => (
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
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  SprintBoardIcon: () => (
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
      <rect x="3" y="4" width="6" height="16" />
      <rect x="10" y="4" width="6" height="10" />
      <rect x="17" y="4" width="4" height="6" />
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
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M8 9h8" />
      <path d="M8 13h8" />
      <path d="M8 17h5" />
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
  X: () => (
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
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
  Alert: () => (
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
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  ChevronDown: () => (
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
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  Refresh: () => (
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
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  ),
  Empty: () => (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 2l1.88 1.88" />
      <path d="M14.12 3.88L16 2" />
      <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
      <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6z" />
    </svg>
  ),
};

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

// ── Inline status select ──────────────────────────────────────────────────────
// ── Task Components (copied from ProjectDetail) ─────────────────────────────
function TaskStatusSelect({ value, onChange, task, user }) {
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
    : ["TODO", "IN_PROGRESS", "DONE"];

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`text-[11px] font-semibold border rounded px-2 py-1 cursor-pointer focus:outline-none appearance-none pr-6 ${colors[value] || colors.TODO}`}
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
        <Icon.ChevronDown />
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

      const res = await API.get("/tasks");
      const allTasks = res.data?.data || res.data || [];

      const qaTasks = allTasks.filter((task) => {
        const ids = [];

        if (task.assignees) {
          task.assignees.forEach((a) => {
            ids.push(typeof a === "object" ? a._id : a);
          });
        }

        if (task.assignedTo) {
          ids.push(
            typeof task.assignedTo === "object"
              ? task.assignedTo._id
              : task.assignedTo,
          );
        }

        if (task.assignee) {
          ids.push(
            typeof task.assignee === "object"
              ? task.assignee._id
              : task.assignee,
          );
        }

        return ids.includes(user?._id);
      });

      setTasks(qaTasks);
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
      const res = await API.post("/bugs", {
        title: newBug.title,
        description: newBug.description,
        severity: newBug.severity,
        taskId: newBug.taskId,
        status: "OPEN",
        reportedBy: user?._id,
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
        taskId: "",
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
      await API.put(`/bugs/${bugId}`, { status: newStatus });
      setBugs((prev) =>
        prev.map((b) => (b._id === bugId ? { ...b, status: newStatus } : b)),
      );
    } catch {
      setError("Failed to update bug status");
    }
  };

  const handleLogout = () => {
    toast.custom((t) => (
      <div className="w-90 rounded-3xl border border-slate-200 bg-white shadow-2xl p-5">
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
  const counts = {
    total: bugs.length,
    open: bugs.filter((b) => b.status === "OPEN").length,
    progress: bugs.filter((b) => b.status === "IN_PROGRESS").length,
    resolved: bugs.filter((b) => b.status === "RESOLVED").length,
    critical: bugs.filter((b) => b.severity === "CRITICAL").length,
    high: bugs.filter((b) => b.severity === "HIGH").length,
  };

  const taskCounts = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    done: tasks.filter((t) => t.status === "DONE").length,
    overdue: tasks.filter((t) => {
      if (!t.dueDate) return false;
      const dueDate = new Date(t.dueDate);
      return dueDate < new Date() && t.status !== "DONE";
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
    if (filterTaskStatus !== "ALL" && task.status !== filterTaskStatus)
      return false;
    if (filterPriority !== "ALL" && task.priority !== filterPriority)
      return false;
    return true;
  });

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim() || !newTask.projectId || !newTask.dueDate) {
      setTaskError("Title, project, and due date are required");
      return;
    }

    setAddingTask(true);
    setTaskError("");

    try {
      const res = await API.post("/tasks", newTask);
      const created = res.data?.data || res.data;
      setTasks([created, ...tasks]);
      setNewTask({
        title: "",
        description: "",
        projectId: "",
        priority: "Medium",
        dueDate: "",
        status: "TODO",
      });
      setShowTaskForm(false);
    } catch (err) {
      console.error(err);
      setTaskError("Failed to create task");
    } finally {
      setAddingTask(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId, status) => {
    try {
      await API.put(`/tasks/${taskId}`, { status });
      setTasks(tasks.map((t) => (t._id === taskId ? { ...t, status } : t)));
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", Ic: Icon.Dashboard },
   
    { id: "projects", label: "Projects", Ic: Icon.Projects },
    { id: "sprints", label: "Sprints", Ic: Icon.SprintBoardIcon },
    { id: "tasks", label: "My Tasks", Ic: Icon.Tasks },
    { id: "bugs", label: "Bug Reports", Ic: Icon.Bug },
     { id: "reports", label: "Reports", Ic: Icon.Report },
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
              {activeTab === "dashboard" && "QA Overview"}

              {activeTab === "bugs" && "Bug Reports"}
              {activeTab === "projects" && "My Projects"}
              {activeTab === "reports" && "Reports"}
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
              <Icon.User />
              <span className="font-medium text-slate-700">{user?.name}</span>
              <span className="text-slate-300">·</span>
              <span className="text-purple-600 font-semibold">QA Engineer</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg text-xs mb-4">
              <Icon.Alert />
              {error}
              <button onClick={() => setError("")} className="ml-auto">
                <Icon.X />
              </button>
            </div>
          )}

          {/* ── DASHBOARD ──────────────────────────────────────────────── */}
          {activeTab === "dashboard" && (
            <div className="space-y-5 max-w-5xl">
              {/* Metric cards */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "Total Bugs",
                    value: counts.total,
                    sub: "all time",
                    dark: true,
                  },
                  {
                    label: "Open",
                    value: counts.open,
                    sub: "need attention",
                    dark: false,
                    warn: counts.open > 0,
                  },
                  {
                    label: "In Progress",
                    value: counts.progress,
                    sub: "being worked on",
                    dark: false,
                  },
                  {
                    label: "Resolved",
                    value: counts.resolved,
                    sub: "fixed & closed",
                    dark: false,
                    ok: true,
                  },
                ].map((c, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-4 border shadow-sm ${c.dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}
                  >
                    <p
                      className={`text-[11px] font-semibold uppercase tracking-wide mb-2 ${c.dark ? "text-slate-400" : "text-slate-500"}`}
                    >
                      {c.label}
                    </p>
                    <p
                      className={`text-3xl font-bold ${c.dark ? "text-white" : c.warn ? "text-red-600" : c.ok ? "text-emerald-600" : "text-slate-800"}`}
                    >
                      {c.value}
                    </p>
                    <p
                      className={`text-[11px] mt-1 ${c.dark ? "text-slate-400" : "text-slate-400"}`}
                    >
                      {c.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Task summary */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "QA Tasks",
                    value: taskCounts.total,
                    sub: "assigned to you",
                    dark: true,
                  },
                  {
                    label: "Todo",
                    value: taskCounts.todo,
                    sub: "waiting work",
                    dark: false,
                  },
                  {
                    label: "In Progress",
                    value: taskCounts.inProgress,
                    sub: "currently active",
                    dark: false,
                  },
                  {
                    label: "Done",
                    value: taskCounts.done,
                    sub: "completed",
                    dark: false,
                    ok: true,
                  },
                ].map((c, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-4 border shadow-sm ${c.dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}
                  >
                    <p
                      className={`text-[11px] font-semibold uppercase tracking-wide mb-2 ${c.dark ? "text-slate-400" : "text-slate-500"}`}
                    >
                      {c.label}
                    </p>
                    <p
                      className={`text-3xl font-bold ${c.dark ? "text-white" : c.ok ? "text-emerald-600" : "text-slate-800"}`}
                    >
                      {c.value}
                    </p>
                    <p className="text-[11px] mt-1 text-slate-400">{c.sub}</p>
                  </div>
                ))}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-2 gap-4">
                {/* Severity breakdown */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Bugs by Severity
                  </p>
                  <div className="space-y-2.5">
                    {Object.entries(SEVERITY).map(([key, cfg]) => {
                      const count = bugs.filter(
                        (b) => b.severity === key,
                      ).length;
                      const pct =
                        counts.total > 0 ? (count / counts.total) * 100 : 0;
                      return (
                        <div key={key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-600">{cfg.label}</span>
                            <span className="font-bold text-slate-800">
                              {count}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full ${cfg.bar} transition-all duration-700`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Status breakdown */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Bugs by Status
                  </p>
                  <div className="space-y-2.5">
                    {[
                      { label: "Open", count: counts.open, color: "#dc2626" },
                      {
                        label: "In Progress",
                        count: counts.progress,
                        color: "#3b82f6",
                      },
                      {
                        label: "Resolved",
                        count: counts.resolved,
                        color: "#059669",
                      },
                      {
                        label: "Won't Fix",
                        count: bugs.filter((b) => b.status === "WONT_FIX")
                          .length,
                        color: "#94a3b8",
                      },
                    ].map((row, i) => {
                      const pct =
                        counts.total > 0 ? (row.count / counts.total) * 100 : 0;
                      return (
                        <div key={i}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-600">{row.label}</span>
                            <span className="font-bold text-slate-800">
                              {row.count}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full transition-all duration-700"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: row.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Critical/High alert */}
              {(counts.critical > 0 || counts.high > 0) && (
                <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <div className="text-red-500 shrink-0">
                    <Icon.Alert />
                  </div>
                  <p className="text-xs text-red-700 font-medium">
                    {counts.critical > 0 && (
                      <>
                        <span className="font-bold">
                          {counts.critical} critical
                        </span>{" "}
                        bug{counts.critical > 1 ? "s" : ""}
                      </>
                    )}
                    {counts.critical > 0 && counts.high > 0 && " and "}
                    {counts.high > 0 && (
                      <>
                        <span className="font-bold">
                          {counts.high} high-severity
                        </span>{" "}
                        bug{counts.high > 1 ? "s" : ""}
                      </>
                    )}
                    {" require immediate attention."}
                  </p>
                  <button
                    onClick={() => {
                      setActiveTab("bugs");
                      setFilterSeverity("CRITICAL");
                    }}
                    className="ml-auto text-[11px] text-red-600 font-semibold hover:underline shrink-0"
                  >
                    View Critical →
                  </button>
                </div>
              )}

              {/* Recent bugs */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">
                    Recent Bug Reports
                  </p>
                  <button
                    onClick={() => setActiveTab("bugs")}
                    className="text-[11px] text-slate-400 hover:text-slate-700 transition"
                  >
                    View all →
                  </button>
                </div>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : bugs.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No bugs reported yet
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {bugs.slice(0, 5).map((bug) => (
                      <div
                        key={bug._id}
                        className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 transition gap-4"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              bug.severity === "CRITICAL"
                                ? "bg-red-500"
                                : bug.severity === "HIGH"
                                  ? "bg-orange-500"
                                  : bug.severity === "MEDIUM"
                                    ? "bg-amber-400"
                                    : "bg-green-500"
                            }`}
                          />
                          <p className="text-xs font-medium text-slate-700 truncate">
                            {bug.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${SEVERITY[bug.severity]?.badge || ""}`}
                          >
                            {SEVERITY[bug.severity]?.label || bug.severity}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded ${STATUS_STYLES[bug.status] || ""}`}
                          >
                            {bug.status?.replace("_", " ")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                    <Icon.Refresh />
                    Refresh
                  </button>
                  <button
                    onClick={() => setShowForm((v) => !v)}
                    className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                  >
                    <Icon.Plus />
                    Report Bug
                  </button>
                </div>
              </div>

              {/* Report form */}
              {showForm && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                    <p className="text-sm font-bold text-slate-800">
                      Report New Bug
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setError("");
                      }}
                      className="text-slate-400 hover:text-slate-700 transition p-1 rounded-md hover:bg-slate-200"
                    >
                      <Icon.X />
                    </button>
                  </div>

                  <form onSubmit={handleReportBug} className="p-5 space-y-3">
                    <Field label="Bug Title" required>
                      <input
                        type="text"
                        className={inputCls}
                        placeholder="e.g. Login button unresponsive on mobile"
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

                    <Field label="Description">
                      <textarea
                        rows="3"
                        className={`${inputCls} resize-none`}
                        placeholder="Steps to reproduce, expected vs actual behavior..."
                        value={newBug.description}
                        onChange={(e) =>
                          setNewBug({
                            ...newBug,
                            description: e.target.value,
                          })
                        }
                      />
                    </Field>

                    <Field label="Severity">
                      <select
                        className={inputCls}
                        value={newBug.severity}
                        onChange={(e) =>
                          setNewBug({
                            ...newBug,
                            severity: e.target.value,
                          })
                        }
                      >
                        <option value="LOW">
                          Low — Minor issue, cosmetic or edge case
                        </option>

                        <option value="MEDIUM">
                          Medium — Functional issue, workaround exists
                        </option>

                        <option value="HIGH">
                          High — Major feature broken, no workaround
                        </option>

                        <option value="CRITICAL">
                          Critical — System down or data loss risk
                        </option>
                      </select>
                    </Field>

                    <Field label="Related Task" required>
                      <select
                        className={inputCls}
                        value={newBug.taskId}
                        onChange={(e) =>
                          setNewBug({
                            ...newBug,
                            taskId: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">Select task...</option>

                        {tasks.map((task) => (
                          <option key={task._id} value={task._id}>
                            {task.title} ({task.status})
                          </option>
                        ))}
                      </select>
                    </Field>

                    {error && <p className="text-xs text-red-500">{error}</p>}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex items-center gap-1.5 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition"
                      >
                        {submitting ? (
                          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Icon.Bug />
                        )}

                        {submitting ? "Submitting..." : "Submit Bug Report"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          setError("");
                        }}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                      >
                        Cancel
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
                      <Icon.X />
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
                    <Icon.Empty />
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
                    <Icon.Plus />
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
            </div>
          )}
          {/* Sprint */}
          {activeTab === "projects" && <ProjectPage onRefresh={() => {}} />}

          {/* Sprint */}
          {activeTab === "sprints" && <SprintPage />}

          {/* ── MY TASKS TAB ───────────────────────────────────────────────── */}
          {activeTab === "tasks" && (
            <div className="max-w-6xl space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    My Tasks
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {tasks.length} task{tasks.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {userProjects.length > 0 && (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                    >
                      <Icon.Plus />
                      Create Task
                    </button>
                  )}
                  <button
                    onClick={fetchTasks}
                    disabled={taskLoading}
                    className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-700 disabled:opacity-50"
                  >
                    <Icon.Refresh />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                <select
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={filterTaskStatus}
                  onChange={(e) => setFilterTaskStatus(e.target.value)}
                >
                  <option value="ALL">All Status</option>
                  <option value="TODO">Todo</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
                <select
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                >
                  <option value="ALL">All Priority</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
                {(filterTaskStatus !== "ALL" || filterPriority !== "ALL") && (
                  <button
                    onClick={() => {
                      setFilterTaskStatus("ALL");
                      setFilterPriority("ALL");
                    }}
                    className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition ml-auto"
                  >
                    <Icon.X />
                    Clear
                  </button>
                )}
                <span className="ml-auto text-sm text-slate-500 font-medium">
                  {filteredTasks.length} task
                  {filteredTasks.length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Tasks Table */}
              {taskLoading ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-slate-500">Loading tasks...</p>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                  <Icon.Tasks className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-lg font-semibold text-slate-600 mb-1">
                    No tasks match filters
                  </p>
                  <p className="text-sm text-slate-500 mb-6">
                    Try adjusting your filters or create a new task
                  </p>
                  <button
                    onClick={() => {
                      setFilterTaskStatus("ALL");
                      setFilterPriority("ALL");
                    }}
                    className="text-sm text-slate-500 hover:text-slate-900 font-medium"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Task
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Project
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Priority
                        </th>

                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Created
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Due Date
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Status
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTasks.map((task) => {
                        const today = new Date();
                        const dueDate = new Date(task.dueDate);
                        const isOverdue =
                          dueDate < today && task.status !== "DONE";

                        const projectNameFromTask =
                          typeof task.projectId === "object"
                            ? task.projectId?.name
                            : typeof task.project === "object"
                              ? task.project?.name
                              : null;

                        const project = projectNameFromTask
                          ? { name: projectNameFromTask }
                          : projects.find(
                              (p) =>
                                p._id === task.projectId ||
                                p._id?.toString() ===
                                  task.projectId?.toString() ||
                                p._id === task.project ||
                                p._id?.toString() === task.project?.toString(),
                            );

                        const isSelfCreated =
                          task?.createdBy?._id === user?._id ||
                          task?.createdBy === user?._id;

                        return (
                          <tr
                            key={task._id}
                            className="hover:bg-slate-50 transition-colors"
                          >
                            {/* Task */}
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-2 h-2 rounded-full ${
                                    task.status === "DONE"
                                      ? "bg-emerald-500"
                                      : task.status === "IN_PROGRESS"
                                        ? "bg-blue-500"
                                        : "bg-slate-400"
                                  }`}
                                />

                                <div>
                                  <p className="font-medium text-sm text-slate-900 line-clamp-1">
                                    {task.title}
                                  </p>

                                  {task.description && (
                                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                                      {task.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Project */}
                            <td className="px-4 py-4">
                              <span className="px-2 py-1 bg-slate-100 text-xs rounded-full text-slate-700 font-medium">
                                {project?.name || "No project"}
                              </span>
                            </td>

                            {/* Priority */}
                            <td className="px-4 py-4">
                              <TaskBadge
                                label={task.priority}
                                variant={getTaskPriorityVariant(task.priority)}
                              />
                            </td>

                            {/* Created Date */}
                            <td className="px-4 py-4 text-xs">
                              <div className="text-slate-600">
                                {task.createdAt
                                  ? new Date(task.createdAt).toLocaleDateString(
                                      "en-US",
                                      {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      },
                                    )
                                  : "—"}
                              </div>
                            </td>

                            {/* Due Date */}
                            <td className="px-4 py-4">
                              <div className="text-xs">
                                <div
                                  className={`font-medium ${
                                    isOverdue
                                      ? "text-red-600"
                                      : "text-slate-900"
                                  }`}
                                >
                                  {dueDate.toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </div>

                                {isOverdue && (
                                  <div className="text-red-500 text-[10px] mt-0.5 font-medium">
                                    Overdue
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Status */}
                            <td className="px-4 py-4">
                              <TaskStatusSelect
                                value={task.status}
                                onChange={(status) =>
                                  handleUpdateTaskStatus(task._id, status)
                                }
                                task={task}
                                user={user}
                              />
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-4 text-center">
                              <div className="flex gap-1.5 justify-center">
                                {isSelfCreated && (
                                  <button
                                    onClick={() => {
                                      setSelectedTask(task);
                                      setShowCreateModal(true);
                                    }}
                                    className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 transition flex items-center justify-center"
                                    title="Edit Task"
                                  >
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
                                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                    </svg>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleViewTask(task)}
                                  className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 transition flex items-center justify-center mx-auto"
                                  title="View Task Details"
                                >
                                  <Icon.Eye className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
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
            getProjectName={(id) =>
              projects.find((p) => p._id === id)?.name || "Unknown"
            }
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

          {/* ── REPORTS TAB ───────────────────────────────────────────────── */}
          {activeTab === "reports" && (
            <div className="space-y-4 max-w-6xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <p className="text-xs font-bold text-slate-700 mb-4">
                    Personal QA Progress
                  </p>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      { label: "Total Tasks", value: taskCounts.total },
                      { label: "Completed", value: taskCounts.done },
                      { label: "In Progress", value: taskCounts.inProgress },
                      { label: "Overdue", value: taskCounts.overdue },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-2xl bg-slate-50 p-4"
                      >
                        <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-2">
                          {item.label}
                        </p>
                        <p className="text-2xl font-bold text-slate-900">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-slate-50 rounded-3xl p-4">
                    <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-3">
                      Completion Rate
                    </p>
                    <div className="flex items-center gap-3">
                      <DonutChart
                        completed={taskCounts.done}
                        total={taskCounts.total}
                      />
                      <div className="space-y-2">
                        <div className="text-sm font-semibold text-slate-800">
                          {taskCounts.done} of {taskCounts.total} tasks done
                        </div>
                        <p className="text-xs text-slate-500">
                          Tasks in progress, overdue and todo show your current
                          QA workload in real time.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <p className="text-xs font-bold text-slate-700 mb-4">
                    Bug Report Summary
                  </p>
                  <div className="space-y-3">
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
                    ].map((item, idx) => {
                      const pct =
                        counts.total > 0
                          ? Math.round((item.value / counts.total) * 100)
                          : 0;
                      return (
                        <div key={idx} className="space-y-2">
                          <div className="flex justify-between text-[11px] text-slate-500">
                            <span>{item.label}</span>
                            <span className="font-semibold text-slate-800">
                              {item.value}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className="h-2 rounded-full"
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
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-3">
                      Bug Severity Breakdown
                    </p>
                    {Object.entries(SEVERITY).map(([key, cfg]) => {
                      const value = bugs.filter(
                        (b) => b.severity === key,
                      ).length;
                      const pct =
                        counts.total > 0
                          ? Math.round((value / counts.total) * 100)
                          : 0;
                      return (
                        <div key={key} className="mb-3 last:mb-0">
                          <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                            <span>{cfg.label}</span>
                            <span className="font-semibold text-slate-800">
                              {value}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${cfg.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <p className="text-xs font-bold text-slate-700 mb-4">
                  Project Progress by Task
                </p>
                {projects.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No assigned projects available yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {projects.map((project) => {
                      const projectTaskCount = tasks.filter((t) => {
                        const projectId =
                          typeof t.projectId === "object"
                            ? t.projectId?._id
                            : t.projectId;
                        return projectId === project._id;
                      }).length;
                      const projectDoneCount = tasks.filter((t) => {
                        const projectId =
                          typeof t.projectId === "object"
                            ? t.projectId?._id
                            : t.projectId;
                        return projectId === project._id && t.status === "DONE";
                      }).length;
                      const pct =
                        projectTaskCount > 0
                          ? Math.round(
                              (projectDoneCount / projectTaskCount) * 100,
                            )
                          : 0;
                      return (
                        <div key={project._id} className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="truncate">{project.name}</span>
                            <span className="font-semibold text-slate-800">
                              {pct}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className="h-2 rounded-full bg-slate-900"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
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
