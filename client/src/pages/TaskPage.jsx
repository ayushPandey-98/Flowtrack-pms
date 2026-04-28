import { useState, useEffect } from "react";
import { API, getTask, addTaskComment } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import TaskViewModal from "../components/TaskViewModal";
import ImportTasksModal from "../components/ImportTasksModal";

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
        const response = await API.get(`/projects/${formData.projectId}/employees`);
        setProjectEmployees(response.data.data || []);
        
        // Validate due date against project start date
        if (formData.dueDate && projectData.startDate) {
          const due = new Date(formData.dueDate);
          const start = new Date(projectData.startDate);
          if (due < start) {
            setDueDateError(`Due date cannot be before project start date (${new Date(projectData.startDate).toLocaleDateString()})`);
          } else {
            setDueDateError("");
          }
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

    // Validate due date vs project start date
    if (selectedProject?.startDate && formData.dueDate) {
      const due = new Date(formData.dueDate + 'T23:59:59'); // End of day
      const projectStart = new Date(selectedProject.startDate);
      if (due < projectStart) {
        toast.error(`Due date must be on or after project start date: ${new Date(selectedProject.startDate).toLocaleDateString()}`);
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
      projectId: typeof task.projectId === "object" ? task.projectId._id : task.projectId,
      assignees: task.assignees?.map((a) => (typeof a === "object" ? a._id : a)) || [],
      priority: task.priority || "Medium",
      dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
      status: task.status,
    };
    setFormData(initialFormData);
    setShowEditModal(true);
    setEditing(false);
    
    // Trigger project loading for edit modal
    if (initialFormData.projectId) {
      try {
        const projectRes = await API.get(`/projects/${initialFormData.projectId}`);
        const projectData = projectRes.data.data || projectRes.data;
        setSelectedProject(projectData);
        
        const response = await API.get(`/projects/${initialFormData.projectId}/employees`);
        setProjectEmployees(response.data.data || []);
      } catch (error) {
        console.error("Error loading edit data:", error);
      }
    }
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();

    // Validate due date vs project start date for update
    if (selectedProject?.startDate && formData.dueDate) {
      const due = new Date(formData.dueDate + 'T23:59:59');
      const projectStart = new Date(selectedProject.startDate);
      if (due < projectStart) {
        toast.error(`Due date must be on or after project start date: ${new Date(selectedProject.startDate).toLocaleDateString()}`);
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

    setEditing(true);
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
        dueDate: "",
        status: "TODO",
      });
      setSelectedProject(null);
      setDueDateError("");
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
  const confirmed = window.confirm("Delete this task?");

  if (!confirmed) return;

  try {
    await API.delete(`/tasks/${taskId}`);

    setTasks((prev) =>
      prev.filter((t) => t._id !== taskId)
    );

    toast.success("Task deleted successfully");
  } catch (err) {
    console.error("Error deleting task:", err);

    toast.error("Failed to delete task");
  }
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

  const today = new Date();
  const filtered = tasks.filter((t) => {
    if (filterStatus !== "ALL" && t.status !== filterStatus) return false;
    if (filterPriority !== "ALL" && t.priority !== filterPriority) return false;
    if (
      searchQuery &&
      !t.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;
    return true;
  });

  const counts = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    progress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    qaTesting: tasks.filter((t) => t.status === "QA_TESTING").length,
    done: tasks.filter((t) => t.status === "DONE").length,
    overdue: tasks.filter(
      (t) => new Date(t.dueDate) < today && t.status !== "DONE",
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
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-50 transition shadow-sm"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Import Tasks
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
            >
              <Icon.Plus />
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
      {showForm && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Create New Task
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fill all required details to create a task
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
            >
              <Icon.X />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleCreate} className="p-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Task Title */}
              <Field label="Task Title" required>
                <input
                  className={inputCls}
                  placeholder="Enter task title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  required
                />
              </Field>

              {/* Description */}
              <Field label="Description">
                <input
                  className={inputCls}
                  placeholder="Optional short description"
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
                    })
                  }
                  required
                >
                  <option value="">Select Project</option>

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

              {/* Assignees Full Width */}
              <div className="md:col-span-2">
                <Field label="Assignees" required>
                  <div className="space-y-3">
                    {/* Top Select All */}
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300"
                          checked={
                            projectEmployees.length > 0 &&
                            formData.assignees.length ===
                              projectEmployees.length
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                assignees: projectEmployees.map(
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
                        />

                        <span className="text-sm font-semibold text-slate-700">
                          Select All Members
                        </span>
                      </label>

                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
                        {formData.assignees.length} Selected
                      </span>
                    </div>

                    {/* Employee List */}
                    <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                      {!formData.projectId ? (
                        <div className="px-4 py-8 text-center text-sm text-slate-400">
                          Select a project first
                        </div>
                      ) : employeesLoading ? (
                        <div className="px-4 py-8 text-center text-sm text-slate-400">
                          Loading employees...
                        </div>
                      ) : projectEmployees.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-slate-400">
                          No employees found
                        </div>
                      ) : (
                        projectEmployees.map((employee) => {
                          const checked = formData.assignees.includes(
                            employee._id,
                          );

                          return (
                            <label
                              key={employee._id}
                              className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-slate-50"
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
                                      assignees: formData.assignees.filter(
                                        (id) => id !== employee._id,
                                      ),
                                    });
                                  }
                                }}
                                className="h-4 w-4 rounded border-slate-300"
                              />

                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-700">
                                {employee.name?.charAt(0)?.toUpperCase()}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                  {employee.name}
                                </p>
                                <p className="truncate text-xs text-slate-500">
                                  {employee.email}
                                </p>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>

                    {/* Selected Users */}
                    {formData.assignees.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="mb-2 text-xs font-semibold text-slate-600">
                          Selected Members
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {formData.assignees.map((id) => {
                            const user = projectEmployees.find(
                              (emp) => emp._id === id,
                            );

                            return (
                              <span
                                key={id}
                                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                              >
                                {user?.name}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormData({
                                      ...formData,
                                      assignees: formData.assignees.filter(
                                        (x) => x !== id,
                                      ),
                                    })
                                  }
                                  className="text-slate-400 hover:text-red-500"
                                >
                                  ×
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </Field>
              </div>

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
              </Field>
            </div>

            {/* Footer Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Icon.Check />
                )}

                {submitting ? "Creating..." : "Create Task"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      {!loading && tasks.length > 0 && (
        <div className="flex items-center gap-3 mb-4">
          <input
            placeholder="Search tasks..."
            className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 placeholder-slate-400 w-48 transition"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="ALL">All Status</option>
            <option value="TODO">Todo</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="QA_TESTING">QA Testing</option>
            <option value="DONE">Done</option>
          </select>
          <select
            className="border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="ALL">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          {(filterStatus !== "ALL" ||
            filterPriority !== "ALL" ||
            searchQuery) && (
            <button
              onClick={() => {
                setFilterStatus("ALL");
                setFilterPriority("ALL");
                setSearchQuery("");
              }}
              className="text-[11px] text-slate-400 hover:text-slate-700 transition flex items-center gap-1"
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
        <div className="bg-white rounded-xl border border-slate-200 p-14 text-center">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
            <Icon.Tasks />
          </div>
          <p className="text-sm font-semibold text-slate-600">No tasks yet</p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Get started by creating your first task
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
          >
            <Icon.Plus />
            Create Task
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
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
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {[
                  "Task",
                  "Project",
                  "Assignee",
                  "Priority",
                  "Due",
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
              {filtered.map((task) => {
                const isOverdue =
                  new Date(task.dueDate) < today && task.status !== "DONE";
                return (
                  <tr
                    key={task._id}
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    {/* Task */}
                    <td className="px-4 py-3 max-w-[200px]">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            task.status === "DONE"
                              ? "bg-emerald-500"
                              : task.status === "IN_PROGRESS"
                                ? "bg-blue-500"
                                : task.status === "QA_TESTING"
                                  ? "bg-purple-500"
                                  : "bg-slate-300"
                          }`}
                        />
                        <div>
                          <p className="font-medium text-slate-800 truncate">
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    {/* Project */}
                    <td className="px-4 py-3 text-slate-500 max-w-[140px] truncate">
                      {getProjectName(task.projectId || task.project)}
                    </td>
                    {/* Assignee */}
                    <td className="px-4 py-3 min-w-[120px]">
                      <div className="flex items-center gap-1.5">
                        {task.assignees && task.assignees.length > 0 ? (
                          <>
                            <div className="flex -space-x-1">
                              {task.assignees.slice(0, 2).map((assignee, i) => {
                                const name = getAssigneeName(assignee);
                                return (
                                  <div
                                    key={i}
                                    className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[9px] font-bold text-slate-600 border-2 border-white ring-1 ring-white"
                                    style={{ zIndex: 2 - i }}
                                  >
                                    {name?.charAt(0)?.toUpperCase()}
                                  </div>
                                );
                              })}
                              {task.assignees.length > 2 && (
                                <div className="w-5 h-5 bg-slate-300 rounded-full flex items-center justify-center text-[9px] font-bold text-slate-600 border-2 border-white ring-1 ring-white">
                                  +{task.assignees.length - 2}
                                </div>
                              )}
                            </div>
                            <span className="text-slate-600 truncate max-w-[80px] ml-2">
                              {task.assignees.length} assignee
                              {task.assignees.length > 1 ? "s" : ""}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-500 text-xs">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </td>
                    {/* Priority */}
                    <td className="px-4 py-3">
                      <Badge
                        label={task.priority}
                        variant={getPriorityVariant(task.priority)}
                      />
                    </td>
                    {/* Due date */}
                    <td className="px-4 py-3">
                      <span
                        className={
                          isOverdue
                            ? "text-red-600 font-semibold"
                            : "text-slate-500"
                        }
                      >
                        {new Date(task.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                        {isOverdue && (
                          <span className="block text-[10px] text-red-400">
                            Overdue
                          </span>
                        )}
                      </span>
                    </td>
                    {/* Status */}
                    <td className="px-4 py-3 min-w-[140px]">
                      <StatusSelect
                        value={task.status}
                        userRole={user?.role}
                        onChange={(val) => handleUpdateStatus(task._id, val)}
                      />
                    </td>
                    <td className="px-4 py-3 min-w-[100px]">
                      <div className="flex items-center gap-1 opacity-100">
                        <button
                          onClick={() => handleViewTask(task)}
                          className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition"
                          title="View task"
                        >
                          <Icon.Eye />
                        </button>
                        {["ADMIN", "PM"].includes(user?.role || "") ? (
                          <>
                            <button
                              onClick={() => handleEditTask(task)}
                              className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded transition"
                              title="Edit task"
                            >
                              <Icon.Edit />
                            </button>
                            <button
                              onClick={() => handleDelete(task._id)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition"
                              title="Delete task"
                            >
                              <Icon.Trash />
                            </button>
                          </>
                        ) : null}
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
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">Edit Task</h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <Icon.X />
                </button>
              </div>
            </div>
            <form onSubmit={handleUpdateTask} className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <Field label="Task Title" required>
                  <input
                    className={inputCls}
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    required
                  />
                </Field>
                <Field label="Description">
                  <input
                    className={inputCls}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                  />
                </Field>
                <Field label="Project" required>
                  <select
                    className={inputCls}
                    value={formData.projectId}
                    onChange={(e) =>
                      setFormData({ ...formData, projectId: e.target.value })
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
                <Field label="Assignees" required>
                  <select
                    className={`${inputCls} h-auto min-h-[100px]`}
                    multiple
                    value={formData.assignees}
                    onChange={(e) => {
                      const selected = Array.from(
                        e.target.selectedOptions,
                        (option) => option.value,
                      );
                      setFormData({ ...formData, assignees: selected });
                    }}
                    required
                  >
{formData.projectId ? (
                      employeesLoading ? (
                        <option>Loading...</option>
                      ) : projectEmployees.length > 0 ? (
                        projectEmployees.map((e) => (
                          <option key={e._id} value={e._id}>
                            {e.name} — {e.email}
                          </option>
                        ))
                      ) : (
                        <option>No employees available for this project</option>
                      )
                    ) : (
                      <option>Select project first to load assignees</option>
                    )}
                  </select>
                  {formData.assignees.length > 0 && (
                    <div className="mt-2 p-2 bg-slate-50 rounded border border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-600 mb-1.5">
                        Selected ({formData.assignees.length}):
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {formData.assignees.map((assigneeId) => {
                          const assignee = projectEmployees.find(
                            (u) => u._id === assigneeId,
                          );
                          return (
                            <span
                              key={assigneeId}
                              className="px-2 py-1 bg-slate-200 text-[10px] rounded-full"
                            >
                              {assignee?.name}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Field>
                <Field label="Priority">
                  <select
                    className={inputCls}
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </Field>
                <Field label="Status">
                  <StatusSelect
                    value={formData.status}
                    onChange={(val) =>
                      setFormData({ ...formData, status: val })
                    }
                    userRole={user?.role}
                  />
                </Field>
                <Field label="Due Date" required>
                  <input
                    type="date"
                    className={inputCls}
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                    required
                  />
                </Field>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={editing}
                  className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition shadow-lg"
                >
                  {editing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Icon.Check />
                  )}
                  {editing ? "Updating..." : "Update Task"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Cancel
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
