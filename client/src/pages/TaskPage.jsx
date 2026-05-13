import { useState, useEffect } from "react";
import { API, getTask, addTaskComment } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import TaskViewModal from "../components/TaskViewModal";
import ImportTasksModal from "../components/ImportTasksModal";
import Icons from "../components/Icons";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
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
      width="14"
      height="14"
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
  Trash: () => (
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
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  ),
  Eye: () => (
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
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Edit: () => (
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
  ),
  Tasks: () => (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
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
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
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
};

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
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

function getPriorityVariant(p) {
  return { High: "high", Medium: "medium", Low: "low" }[p] || "default";
}
// function getStatusVariant(s) {
//   return (
//     { DONE: "done", IN_PROGRESS: "progress", TODO: "todo" }[s] || "default"
//   );
// }

// ── Field wrapper ─────────────────────────────────────────────────────────────
function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition";

// ── Status select (inline, styled) ───────────────────────────────────────────
function StatusSelect({ value, onChange /*, userRole */ }) {
  const colors = {
    TODO: "bg-slate-50 text-slate-600 border-slate-200",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    QA_TESTING: "bg-purple-50 text-purple-700 border-purple-200",
    DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  const options = ["TODO", "IN_PROGRESS", "QA_TESTING", "DONE"];

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`text-[11px] font-semibold border rounded px-2 py-1 cursor-pointer focus:outline-none appearance-none pr-5 ${colors[value] || colors.TODO}`}
      style={{ backgroundImage: "none" }}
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

/* eslint-disable-next-line no-unused-vars */
function getStatusVariant(s) {
  return (
    {
      DONE: "done",
      IN_PROGRESS: "progress",
      TODO: "todo",
      QA_TESTING: "qa",
    }[s] || "default"
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function TasksPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projectEmployees, setProjectEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetails, setTaskDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [taskLoading, setTaskLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterPriority, setFilterPriority] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    projectId: "",
    assignees: [],
    priority: "Medium",
    dueDate: "",
    status: "TODO",
  });
  const [selectedProject, setSelectedProject] = useState(null);
  const [dueDateError, setDueDateError] = useState("");
  // Start date is not used for task create/import; keeping edit-only form logic guarded.
  const [startDateError, setStartDateError] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");

  const canCreate = user?.role === "ADMIN" || user?.role === "PM";

  // Fetch project-specific employees when project changes
  useEffect(() => {
    if (!formData.projectId) {
      setProjectEmployees([]);
      setFormData((prev) => ({ ...prev, assignees: [] }));
      setSelectedProject(null);
      setDueDateError("");
      return;
    }

    const fetchProjectData = async () => {
      try {
        setEmployeesLoading(true);
        // Fetch project details including startDate
        const projectRes = await API.get(`/projects/${formData.projectId}`);
        const projectData = projectRes.data.data || projectRes.data;
        setSelectedProject(projectData);

        // Fetch employees
        const response = await API.get(
          `/projects/${formData.projectId}/employees`,
        );
        setProjectEmployees(response.data.data || []);

        // Validate due date against project start date (UI enforces min as well)
        if (formData.dueDate && projectData.startDate) {
          const due = new Date(formData.dueDate);
          const start = new Date(projectData.startDate);
          if (due < start) {
            setDueDateError(
              `Due date cannot be before project start date (${start.toLocaleDateString()})`,
            );
          } else {
            setDueDateError("");
          }
        } else {
          setDueDateError("");
        }
      } catch (error) {
        console.error("Error fetching project data:", error);
        setProjectEmployees([]);
        setSelectedProject(null);
        setDueDateError("");
      } finally {
        setEmployeesLoading(false);
      }
    };

    fetchProjectData();
  }, [formData.projectId, formData.dueDate]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projectsRes, tasksRes, employeesRes] = await Promise.all([
        API.get("/projects"),
        API.get("/tasks"),
        API.get("/users"),
      ]);
      setProjects(projectsRes.data || []);
      setTasks(tasksRes.data?.data || tasksRes.data || []);
      setEmployees(
        (employeesRes.data || []).filter((u) => u.role === "EMPLOYEE"),
      );
      setProjectEmployees([]);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    // Validate due date vs project start date (startDate removed)
    if (selectedProject?.startDate && formData.dueDate) {
      const due = new Date(formData.dueDate + "T23:59:59"); // End of day
      const projectStart = new Date(selectedProject.startDate);
      if (due < projectStart) {
        toast.error(
          `Due date must be on or after project start date: ${projectStart.toLocaleDateString()}`,
        );
        return;
      }
    }

    if (
      !formData.title.trim() ||
      !formData.projectId ||
      !formData.assignees?.length ||
      !formData.dueDate ||
      dueDateError
    ) {
      toast.error("Please fill all required fields and fix validation errors");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description || "",
        projectId: formData.projectId,
        assignees: formData.assignees,
        priority: formData.priority,
        dueDate: formData.dueDate,

        status: formData.status,
      };
      const res = await API.post("/tasks", payload);

      const newTask = res.data?.data || res.data;

      setTasks((prev) => [...prev, newTask]);

      setFormData({
        title: "",
        description: "",
        projectId: "",
        assignees: [],
        priority: "Medium",
        dueDate: "",
        status: "TODO",
      });

      setSelectedProject(null);
      setDueDateError("");

      setShowForm(false);
      toast.success("Task created successfully!");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to create task",
      );
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdateStatus = async (taskId, newStatus) => {
    try {
      await API.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
      );
    } catch (err) {
      console.error("Error updating task:", err);
    }
  };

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

  const filteredEmployees = projectEmployees.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
      emp.email?.toLowerCase().includes(employeeSearch.toLowerCase()),
  );

  // Include current user (Admin/PM) in assignee list if they are creating a personal task
  const assigneeList = canCreate
    ? [
        {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        ...filteredEmployees,
      ]
    : filteredEmployees;
  const handleAddComment = async (e) => {
    e.preventDefault();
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

  const handleEditTask = async (task) => {
    setSelectedTask(task);
    const initialFormData = {
      title: task.title,
      description: task.description || "",
      projectId:
        typeof task.projectId === "object"
          ? task.projectId._id
          : task.projectId,
      assignees:
        task.assignees?.map((a) => (typeof a === "object" ? a._id : a)) || [],
      priority: task.priority || "Medium",
      startDate: task.startDate ? task.startDate.split("T")[0] : "",
      dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
      status: task.status,
    };
    setFormData(initialFormData);
    setShowEditModal(true);
    setEditing(false);

    // Trigger project loading for edit modal
    if (initialFormData.projectId) {
      try {
        const projectRes = await API.get(
          `/projects/${initialFormData.projectId}`,
        );
        const projectData = projectRes.data.data || projectRes.data;
        setSelectedProject(projectData);

        const response = await API.get(
          `/projects/${initialFormData.projectId}/employees`,
        );
        setProjectEmployees(response.data.data || []);
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    }
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();

    // Validate start date vs project start date
    if (selectedProject?.startDate && formData.startDate) {
      const taskStart = new Date(formData.startDate);
      const projectStart = new Date(selectedProject.startDate);
      if (taskStart < projectStart) {
        toast.error(
          `Start date must be on or after project start date: ${projectStart.toLocaleDateString()}`,
        );
        return;
      }
    }

    // Validate due date vs task start date
    if (formData.dueDate && formData.startDate) {
      const due = new Date(formData.dueDate + "T23:59:59");
      const taskStart = new Date(formData.startDate);
      if (due < taskStart) {
        toast.error("Due date must be on or after task start date");
        return;
      }
    }

    // Validate due date vs project start date for update
    if (selectedProject?.startDate && formData.dueDate) {
      const due = new Date(formData.dueDate + "T23:59:59");
      const projectStart = new Date(selectedProject.startDate);
      if (due < projectStart) {
        toast.error(
          `Due date must be on or after project start date: ${projectStart.toLocaleDateString()}`,
        );
        return;
      }
    }

    if (
      !formData.title.trim() ||
      !formData.projectId ||
      !formData.assignees?.length ||
      !formData.dueDate ||
      dueDateError ||
      startDateError
    ) {
      toast.error("Please fill all required fields and fix validation errors");
      return;
    }

    setEditing(true);
    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description || "",
        projectId: formData.projectId,
        assignees: formData.assignees,
        priority: formData.priority,
        startDate: formData.startDate || null,
        dueDate: formData.dueDate,
        status: formData.status,
      };
      const res = await API.put(`/tasks/${selectedTask._id}`, payload);
      const updatedTask = res.data?.data || res.data;

      setTasks((prev) =>
        prev.map((t) => (t._id === selectedTask._id ? updatedTask : t)),
      );

      setShowEditModal(false);
      setFormData({
        title: "",
        description: "",
        projectId: "",
        assignees: [],
        priority: "Medium",
        startDate: "",
        dueDate: "",
        status: "TODO",
      });
      setSelectedProject(null);
      setDueDateError("");
      setStartDateError("");
      toast.success("Task updated successfully!");
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to update task",
      );
    } finally {
      setEditing(false);
    }
  };

  const handleDelete = async (taskId) => {
    toast.custom((t) => (
      <div className="w-[360px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <Icon.Alert />
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-bold text-slate-800">Delete Task</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Are you sure you want to delete this task?
            </p>

            <p className="mt-1 text-[11px] text-red-500 font-medium">
              This action cannot be undone.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            onClick={() => toast.dismiss(t)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Cancel
          </button>

          <button
            onClick={async () => {
              toast.dismiss(t);

              try {
                await API.delete(`/tasks/${taskId}`);

                setTasks((prev) => prev.filter((task) => task._id !== taskId));

                toast.success("Task deleted successfully");
              } catch (err) {
                console.error("Error deleting task:", err);

                toast.error("Failed to delete task");
              }
            }}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
          >
            Delete
          </button>
        </div>
      </div>
    ));
  };

  const getAssigneesPreview = (assignees) => {
    if (!assignees || assignees.length === 0) return "Unassigned";
    if (assignees.length === 1) return getAssigneeName(assignees[0]);
    return (
      assignees.slice(0, 2).map(getAssigneeName).join(", ") +
      (assignees.length > 2 ? ` +${assignees.length - 2}` : "")
    );
  };

  const getAssigneeName = (a) => {
    if (typeof a === "object" && a?.name) return a.name;
    return employees.find((e) => e._id === a)?.name || "—";
  };
  const getProjectName = (p) => {
    if (typeof p === "object" && p?.name) return p.name;
    return projects.find((pr) => pr._id === p)?.name || "—";
  };

  /* eslint-disable-next-line no-unused-vars */
  const getAssigneeRole = (a) => {
    if (typeof a === "object" && a?.role) return a.role;
    return employees.find((e) => e._id === a)?.role || "EMPLOYEE";
  };

  const toDay = (d) => {
    // dueDate is stored as YYYY-MM-DD (date-only). Normalize to local midnight.
    const x = new Date(d);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate());
  };

  const today = toDay(new Date());
  const filtered = tasks.filter((t) => {
    // Status filter
    if (filterStatus !== "ALL" && t.status !== filterStatus) return false;

    // Priority filter
    if (filterPriority !== "ALL" && t.priority !== filterPriority) return false;

    // Task title search
    if (
      searchQuery &&
      !t.title?.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;

    // Assignee/User search
    if (userSearch) {
      const assigneeNames =
        t.assignees
          ?.map((a) =>
            typeof a === "object"
              ? a.name
              : employees.find((e) => e._id === a)?.name,
          )
          .join(" ")
          .toLowerCase() || "";

      if (!assigneeNames.includes(userSearch.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  const counts = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    progress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    qaTesting: tasks.filter((t) => t.status === "QA_TESTING").length,
    done: tasks.filter((t) => t.status === "DONE").length,
    overdue: tasks.filter(
      (t) => {
        if (!t.dueDate) return false;
        const dueDay = toDay(t.dueDate);
        return dueDay < today && t.status !== "DONE";
      },
    ).length,
  };

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="max-w-6xl"
    >
      {/* Page header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Task Management
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {tasks.length} task{tasks.length !== 1 ? "s" : ""} total
          </p>
        </div>
        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Refresh */}
            <button
              onClick={() => fetchData()}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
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
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10" />
                <path d="M20.49 15A9 9 0 0 1 6.36 18.36L1 14" />
              </svg>
              Refresh
            </button>

            {/* Import */}
            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Import Tasks
            </button>

            {/* Create */}
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Icons.Plus />
              Create Task
            </button>
          </div>
        )}
      </div>

      {/* Summary strip */}

      <div className="grid grid-cols-5 gap-3 mb-5">
        {[
          { label: "Total", val: counts.total, dark: true },
          { label: "Todo", val: counts.todo, dark: false },
          { label: "In Progress", val: counts.progress, dark: false },
          { label: "QA Testing", val: counts.qaTesting, dark: false },
          { label: "Done", val: counts.done, dark: false },
        ].map((s, i) => (
          <div
            key={i}
            className={`rounded-xl px-3 py-2.5 flex items-center justify-between border shadow-sm ${
              s.dark
                ? "bg-slate-900 border-slate-800"
                : "bg-white border-slate-200"
            }`}
          >
            <span
              className={`text-[11px] font-medium ${s.dark ? "text-slate-400" : "text-slate-500"}`}
            >
              {s.label}
            </span>
            <span
              className={`text-lg font-bold ${s.dark ? "text-white" : "text-slate-800"}`}
            >
              {s.val}
            </span>
          </div>
        ))}
      </div>

      {/* Create Task Form */}
      {/* Create Task Form */}
      {showForm && (
        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Create New Task
              </h2>

              <p className="mt-0.5 text-xs text-slate-500">
                Add task details and assign team members
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <Icon.X className="h-4 w-4" />
            </button>
          </div>

          {/* Form */}
       <form onSubmit={handleCreate} className="space-y-4 p-5">
  {/* ================================================= */}
  {/* ROW 1 */}
  {/* ================================================= */}
  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
    
    {/* Title */}
    <Field label="Task Title" required>
      <input
        className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-100"
        placeholder="Enter task title"
        value={formData.title}
        onChange={(e) =>
          setFormData({
            ...formData,
            title: e.target.value,
          })
        }
        required
      />
    </Field>

    {/* Project */}
    <Field label="Project" required>
      <select
        className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-700 focus:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-100"
        value={formData.projectId}
        onChange={(e) =>
          setFormData({
            ...formData,
            projectId: e.target.value,
          })
        }
        required
      >
        <option value="">
          Select Project
        </option>

        {projects.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
          </option>
        ))}
      </select>
    </Field>
  </div>

  {/* ================================================= */}
  {/* DESCRIPTION */}
  {/* ================================================= */}
  <Field label="Description">
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <textarea
        rows={4}
        placeholder="Write task details or Add notes here..."
        value={formData.description}
        onChange={(e) =>
          setFormData({
            ...formData,
            description: e.target.value,
          })
        }
        className="w-full resize-none rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-200 focus:bg-white focus:outline-none"
      />

      <div className="mt-2 flex items-center justify-between">
        <p className="text-[11px] text-slate-400">
          Supports detailed descriptions
        </p>

        <span className="text-[11px] font-medium text-slate-500">
          {formData.description?.length || 0} chars
        </span>
      </div>
    </div>
  </Field>

  {/* ================================================= */}
  {/* ROW 3 */}
  {/* ================================================= */}
  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
    
    {/* Priority */}
    <Field label="Priority">
      <select
        className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-700 focus:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-100"
        value={formData.priority}
        onChange={(e) =>
          setFormData({
            ...formData,
            priority: e.target.value,
          })
        }
      >
        <option>Low</option>
        <option>Medium</option>
        <option>High</option>
      </select>
    </Field>

    {/* Due Date */}
    <div className="md:col-span-2">
      <Field label="Due Date" required>
        <div className="relative">
          <input
            type="date"
            value={formData.dueDate}
            onChange={(e) =>
              setFormData({
                ...formData,
                dueDate: e.target.value,
              })
            }
            min={
              selectedProject?.startDate || undefined
            }
            required
            className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full"
          />

          <div className="flex h-11 items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 hover:border-slate-300 hover:bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icons.Calendar/>
              </div>

              <span
                className={`text-sm font-medium ${
                  formData.dueDate
                    ? "text-slate-700"
                    : "text-slate-400"
                }`}
              >
                {formData.dueDate
                  ? new Date(
                      formData.dueDate,
                    ).toLocaleDateString(
                      "en-GB",
                    )
                  : "Select due date"}
              </span>
            </div>

            <Icons.ChevronRight />
          </div>
        </div>

        {dueDateError && (
          <p className="mt-1 text-[11px] text-red-500">
            {dueDateError}
          </p>
        )}
      </Field>
    </div>
  </div>

  {/* ================================================= */}
  {/* STATUS */}
  {/* ================================================= */}
  <Field label="Status">
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <StatusSelect
        value={formData.status}
        onChange={(val) =>
          setFormData({
            ...formData,
            status: val,
          })
        }
        userRole={user?.role}
      />
    </div>
  </Field>

  {/* ================================================= */}
  {/* ASSIGNEES */}
  {/* ================================================= */}
  <Field label="Assign Members" required>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      
      {/* Header */}
      <div className="border-b border-slate-100 p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          
          {/* Search */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search employee..."
              value={employeeSearch}
              onChange={(e) =>
                setEmployeeSearch(e.target.value)
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-300 focus:bg-white focus:outline-none"
            />

            <div className="absolute left-3 top-3 text-slate-400">
              <Icons.Search />
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            
            {/* Select All */}
            {assigneeList.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={
                    assigneeList.length > 0 &&
                    assigneeList.every((emp) =>
                      formData.assignees.includes(
                        emp._id,
                      ),
                    )
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setFormData({
                        ...formData,
                        assignees:
                          assigneeList.map(
                            (emp) => emp._id,
                          ),
                      });
                    } else {
                      setFormData({
                        ...formData,
                        assignees: [],
                      });
                    }
                  }}
                  className="h-4 w-4 rounded"
                />

                Select All
              </label>
            )}

            {/* Count */}
            <div className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {formData.assignees.length} Selected
            </div>
          </div>
        </div>
      </div>

      {/* Employees */}
      <div className="max-h-[260px] overflow-y-auto p-3">
        {!formData.projectId ? (
          <div className="py-8 text-center text-sm text-slate-400">
            Select a project first
          </div>
        ) : employeesLoading ? (
          <div className="py-8 text-center text-sm text-slate-400">
            Loading employees...
          </div>
        ) : assigneeList.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No employees found
          </div>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {assigneeList.map((employee) => {
              const checked =
                formData.assignees.includes(
                  employee._id,
                );

              return (
                <label
                  key={employee._id}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                    checked
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({
                          ...formData,
                          assignees: [
                            ...formData.assignees,
                            employee._id,
                          ],
                        });
                      } else {
                        setFormData({
                          ...formData,
                          assignees:
                            formData.assignees.filter(
                              (id) =>
                                id !== employee._id,
                            ),
                        });
                      }
                    }}
                    className="h-4 w-4 rounded"
                  />

                  {/* Avatar */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                    {employee.name
                      ?.charAt(0)
                      ?.toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {employee.name}
                    </p>

                    <p className="truncate text-xs text-slate-500">
                      {employee.email}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>

    {/* Selected */}
    {formData.assignees.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-2">
        {formData.assignees.map((id) => {
          const user = projectEmployees.find(
            (emp) => emp._id === id,
          );

          return (
            <div
              key={id}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold">
                {user?.name
                  ?.charAt(0)
                  ?.toUpperCase()}
              </span>

              {user?.name}

              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    assignees:
                      formData.assignees.filter(
                        (x) => x !== id,
                      ),
                  })
                }
                className="text-slate-400 hover:text-red-500"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    )}
  </Field>

  {/* FOOTER */}
  <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
    <button
      type="button"
      onClick={() => setShowForm(false)}
      className="h-11 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
    >
      Cancel
    </button>

    <button
      type="submit"
      disabled={submitting}
      className="inline-flex h-11 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
    >
      {submitting ? (
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
      ) : (
        <Icon.Check className="h-4 w-4" />
      )}

      {submitting
        ? "Creating..."
        : "Create Task"}
    </button>
  </div>
</form>
        </div>
      )}

      {/* Filters */}
      {!loading && tasks.length > 0 && (
        <div className="mb-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            {/* Task Search */}
            <div className="relative">
              <input
                placeholder="Search task..."
                className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <svg
                className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>

            {/* User Search */}
            <div className="relative">
              <input
                placeholder="Search user..."
                className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />

              <svg
                className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>

            {/* Status Filter */}
            <select
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">All Status</option>
              <option value="TODO">Todo</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="QA_TESTING">QA Testing</option>
              <option value="DONE">Done</option>
            </select>

            {/* Priority Filter */}
            <select
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="ALL">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Clear Filters */}
            {(filterStatus !== "ALL" ||
              filterPriority !== "ALL" ||
              searchQuery ||
              userSearch) && (
              <button
                onClick={() => {
                  setFilterStatus("ALL");
                  setFilterPriority("ALL");
                  setSearchQuery("");
                  setUserSearch("");
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                Clear Filters
              </button>
            )}

            {/* Result Count */}
            <div className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {filtered.length} Result
              {filtered.length !== 1 ? "s" : ""}
            </div>
          </div>
        </div>
      )}

      {/* Overdue banner */}
      {counts.overdue > 0 && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mb-4 text-xs text-red-700">
          <Icon.Alert />
          <span className="font-bold">{counts.overdue}</span>
          <span>
            task{counts.overdue > 1 ? "s are" : " is"} past due date and not yet
            completed.
          </span>
        </div>
      )}

      {/* Tasks table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center shadow-sm">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
            <Icon.Tasks />
          </div>

          <p className="text-sm font-semibold text-slate-700">No tasks yet</p>

          <p className="text-xs text-slate-400 mt-1 mb-4">
            Get started by creating your first task
          </p>

          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-slate-800 transition"
          >
            <Icon.Plus />
            Create Task
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-600">
            No tasks match your filters
          </p>

          <button
            onClick={() => {
              setFilterStatus("ALL");
              setFilterPriority("ALL");
              setSearchQuery("");
            }}
            className="mt-2 text-xs text-slate-400 hover:text-slate-700 transition"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full table-fixed">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="w-[18%] px-3 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Task
                </th>
                <th className="w-[14%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Project
                </th>
                <th className="w-[14%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Assignee
                </th>
                <th className="w-[10%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Priority
                </th>
                <th className="w-[10%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Created
                </th>
                <th className="w-[10%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Due
                </th>
                <th className="w-[14%] px-2 py-2.5 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Status
                </th>
                <th className="w-[10%] px-2 py-2.5 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((task) => {
                const isOverdue = (() => {
                  if (!task.dueDate) return false;
                  const dueDay = toDay(task.dueDate);
                  return dueDay < today && task.status !== "DONE";
                })();
                return (
                  <tr
                    key={task._id}
                    onClick={() => handleViewTask(task)}
                    className="hover:bg-slate-50 transition cursor-pointer"
                  >
                    {/* TASK */}
                    <td className="px-3 py-3">
                      <div className="flex items-start gap-2">
                        <div
                          className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                            task.status === "DONE"
                              ? "bg-emerald-500"
                              : task.status === "IN_PROGRESS"
                                ? "bg-blue-500"
                                : task.status === "QA_TESTING"
                                  ? "bg-purple-500"
                                  : "bg-slate-300"
                          }`}
                        />
                        <p className="text-[12px] font-medium text-slate-900 leading-4 break-words">
                          {task.title}
                        </p>
                      </div>
                    </td>

                    {/* PROJECT */}
                    <td className="px-2 py-3">
                      <p className="text-[10px] font-semibold text-slate-600 truncate">
                        {getProjectName(task.projectId || task.project)}
                      </p>
                    </td>

                    {/* ASSIGNEE */}
                    <td className="px-2 py-3">
                      {task.assignees?.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[8px] font-semibold text-slate-700 shrink-0">
                            {getAssigneeName(task.assignees[0])
                              ?.charAt(0)
                              ?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[9px] text-slate-700 truncate">
                              {getAssigneeName(task.assignees[0])}
                            </p>
                            {task.assignees.length > 1 && (
                              <p className="text-[9px] text-slate-400 font-medium">
                                +{task.assignees.length - 1}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          Unassigned
                        </span>
                      )}
                    </td>

                    {/* PRIORITY */}
                    <td className="px-2 py-3 text-[10px] whitespace-nowrap">
                      <Badge
                        label={task.priority}
                        variant={getPriorityVariant(task.priority)}
                      />
                    </td>

                    {/* CREATED */}
                    <td className="px-2 py-3 text-[10px] text-slate-500 whitespace-nowrap">
                      {task.createdAt
                        ? new Date(task.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "-"}
                    </td>

                    {/* DUE */}
                    <td className="px-2 py-3 whitespace-nowrap">
                      <p
                        className={`text-[10px] ${
                          isOverdue
                            ? "text-red-600 font-semibold"
                            : "text-slate-600"
                        }`}
                      >
                        {new Date(task.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                      {isOverdue && (
                        <p className="text-[9px] text-red-400">Overdue</p>
                      )}
                    </td>

                    {/* STATUS */}
                    <td
                      className="px-2 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="scale-[0.9] origin-left">
                        <StatusSelect
                          value={task.status}
                          userRole={user?.role}
                          onChange={(val) => handleUpdateStatus(task._id, val)}
                        />
                      </div>
                    </td>

                    {/* ACTIONS */}
                    <td
                      className="px-2 py-3 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleViewTask(task)}
                          className="p-1 text-slate-500 hover:bg-slate-100 rounded-md transition"
                        >
                          <Icon.Eye />
                        </button>

                        {["ADMIN", "PM"].includes(user?.role || "") && (
                          <>
                            <button
                              onClick={() => handleEditTask(task)}
                              className="p-1 text-blue-500 hover:bg-blue-50 rounded-md transition"
                            >
                              <Icon.Edit />
                            </button>
                            <button
                              onClick={() => handleDelete(task._id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded-md transition"
                            >
                              <Icon.Trash />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TaskViewModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        selectedTask={selectedTask || taskDetails}
        projects={projects}
        employees={employees}
        comments={comments}
        onAddComment={handleAddComment}
        newComment={newComment}
        onNewCommentChange={(val) => setNewComment(val)}
        isLoading={taskLoading || commentLoading}
        getProjectName={getProjectName}
        getAssigneeName={getAssigneeName}
        getAssigneesPreview={getAssigneesPreview}
      />
      {/* Edit Modal */}
      {showEditModal && selectedTask && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 z-10 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Edit Task
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Update task details and assign team members
                  </p>
                </div>

                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
                >
                  <Icon.X />
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateTask} className="p-6 space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Title */}
                <Field label="Task Title" required>
                  <input
                    className={inputCls}
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        title: e.target.value,
                      })
                    }
                    required
                  />
                </Field>

                {/* Description */}
                <Field label="Description">
                  <input
                    className={inputCls}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                  />
                </Field>

                {/* Project */}
                <Field label="Project" required>
                  <select
                    className={inputCls}
                    value={formData.projectId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectId: e.target.value,
                        assignees: [],
                      })
                    }
                    required
                  >
                    <option value="">Select project</option>

                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </Field>

                {/* Priority */}
                <Field label="Priority">
                  <select
                    className={inputCls}
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        priority: e.target.value,
                      })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </Field>

                {/* Start Date */}
                {/* <Field label="Start Date">
                  <input
                    type="date"
                    className={inputCls}
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        startDate: e.target.value,
                      })
                    }
                  />
                  {startDateError && (
                    <p className="mt-1 text-[11px] text-red-500">
                      {startDateError}
                    </p>
                  )}
                </Field> */}

                {/* Due Date */}
                <Field label="Due Date" required>
                  <input
                    type="date"
                    className={inputCls}
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        dueDate: e.target.value,
                      })
                    }
                    required
                  />
                  {dueDateError && (
                    <p className="mt-1 text-[11px] text-red-500">
                      {dueDateError}
                    </p>
                  )}
                </Field>

                {/* Status */}
                <Field label="Status">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-700">
                        Task Status
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          formData.status === "DONE"
                            ? "bg-emerald-50 text-emerald-700"
                            : formData.status === "IN_PROGRESS"
                              ? "bg-blue-50 text-blue-700"
                              : formData.status === "QA_TESTING"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {formData.status === "TODO" && "To Do"}
                        {formData.status === "IN_PROGRESS" && "In Progress"}
                        {formData.status === "QA_TESTING" && "QA Testing"}
                        {formData.status === "DONE" && "Completed"}
                      </span>
                    </div>

                    <StatusSelect
                      value={formData.status}
                      onChange={(val) =>
                        setFormData({
                          ...formData,
                          status: val,
                        })
                      }
                      userRole={user?.role}
                    />
                  </div>
                </Field>
              </div>

              {/* Assignees */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700">
                    Assign Employees
                  </label>

                  <span className="text-[11px] text-slate-500">
                    {formData.assignees.length} selected
                  </span>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  {/* Top Bar */}
                  <div className="p-3 border-b border-slate-100 bg-slate-50 space-y-3">
                    {/* Search */}
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search employee..."
                        value={employeeSearch}
                        onChange={(e) => setEmployeeSearch(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                      />
                    </div>

                    {/* Select All */}
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={
                          filteredEmployees.length > 0 &&
                          filteredEmployees.every((emp) =>
                            formData.assignees.includes(emp._id),
                          )
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({
                              ...formData,
                              assignees: [
                                ...new Set([
                                  ...formData.assignees,
                                  ...filteredEmployees.map((emp) => emp._id),
                                ]),
                              ],
                            });
                          } else {
                            setFormData({
                              ...formData,
                              assignees: formData.assignees.filter(
                                (id) =>
                                  !filteredEmployees.some(
                                    (emp) => emp._id === id,
                                  ),
                              ),
                            });
                          }
                        }}
                        className="w-4 h-4 rounded"
                      />
                      Select All
                    </label>
                  </div>

                  {/* Employee List */}
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {formData.projectId ? (
                      employeesLoading ? (
                        <div className="p-4 text-xs text-slate-500">
                          Loading employees...
                        </div>
                      ) : filteredEmployees.length > 0 ? (
                        filteredEmployees.map((emp) => {
                          const checked = formData.assignees.includes(emp._id);

                          return (
                            <label
                              key={emp._id}
                              className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition hover:bg-slate-50 ${
                                checked ? "bg-slate-50" : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData({
                                      ...formData,
                                      assignees: [
                                        ...formData.assignees,
                                        emp._id,
                                      ],
                                    });
                                  } else {
                                    setFormData({
                                      ...formData,
                                      assignees: formData.assignees.filter(
                                        (id) => id !== emp._id,
                                      ),
                                    });
                                  }
                                }}
                                className="w-4 h-4 rounded"
                              />

                              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-[11px] font-bold text-slate-700 shrink-0">
                                {emp.name?.charAt(0)?.toUpperCase()}
                              </div>

                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-slate-800 truncate">
                                  {emp.name}
                                </p>

                                <p className="text-[11px] text-slate-500 truncate">
                                  {emp.email}
                                </p>
                              </div>
                            </label>
                          );
                        })
                      ) : (
                        <div className="p-4 text-xs text-slate-500 text-center">
                          No employees found
                        </div>
                      )
                    ) : (
                      <div className="p-4 text-xs text-slate-500 text-center">
                        Select project first
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected */}
                {formData.assignees.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {formData.assignees.map((id) => {
                      const emp = projectEmployees.find((e) => e._id === id);

                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-medium text-slate-700"
                        >
                          {emp?.name}

                          <button
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                assignees: formData.assignees.filter(
                                  (a) => a !== id,
                                ),
                              })
                            }
                            className="text-slate-400 hover:text-red-500 transition"
                          >
                            ✕
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={editing}
                  className="min-w-[150px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {editing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Icon.Check />
                  )}

                  {editing ? "Updating..." : "Update Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImportTasksModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        projects={projects}
        onImportSuccess={(importedTasks) => {
          setTasks((prev) => [...importedTasks, ...prev]);
        }}
      />
    </div>
  );
}
