import { useState, useEffect, useCallback } from "react";
import { API, projectAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { useParams } from "react-router-dom";
import CloneProjectModal from "../components/CloneProjectModal.jsx";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Back: () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
  Tasks: () => (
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
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <polyline points="3 6 4 7 6 5" />
      <polyline points="3 12 4 13 6 11" />
      <polyline points="3 18 4 19 6 17" />
    </svg>
  ),
  Timeline: () => (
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
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Analytics: () => (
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
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  ),
  Settings: () => (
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
      <circle cx="12" cy="12" r="3" />
      <path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2" />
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
  Check: () => (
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
  ),
  X: () => (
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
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
  Users: () => (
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
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Calendar: () => (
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
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Alert: () => (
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
  Save: () => (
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
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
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
  Arrow: () => (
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
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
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
};

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const s = {
    done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    progress: "bg-blue-50 text-blue-700 border border-blue-200",
    todo: "bg-slate-50 text-slate-600 border border-slate-200",
    high: "bg-red-50 text-red-700 border border-red-200",
    medium: "bg-amber-50 text-amber-700 border border-amber-200",
    low: "bg-green-50 text-green-700 border border-green-200",
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    completed: "bg-slate-100 text-slate-600 border border-slate-200",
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

function getStatusVariant(s) {
  return (
    {
      DONE: "done",
      IN_PROGRESS: "progress",
      TODO: "todo",
      Active: "active",
      Planning: "planning",
      Completed: "completed",
    }[s] || "default"
  );
}
function getPriorityVariant(p) {
  return { High: "high", Medium: "medium", Low: "low" }[p] || "default";
}

// ── HBar ──────────────────────────────────────────────────────────────────────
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

// ── Donut chart ───────────────────────────────────────────────────────────────
function DonutChart({ value, total }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = 32,
    cx = 40,
    cy = 40,
    circ = 2 * Math.PI * r;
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
          stroke="#0f172a"
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
          style={{ transition: "stroke-dashoffset 0.7s ease" }}
        />
        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#0f172a"
        >
          {pct}%
        </text>
      </svg>
      <p className="text-[11px] text-slate-500 mt-1">completion</p>
    </div>
  );
}

// ── Inline field ──────────────────────────────────────────────────────────────
const inputCls =
  "w-full border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition";

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

// ── Inline status select ──────────────────────────────────────────────────────
function StatusSelect({ value, onChange }) {
  const colors = {
    TODO: "bg-slate-50 text-slate-600 border-slate-200",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    QA_TESTING: "bg-purple-50 text-purple-700 border-purple-200",
    DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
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
      <option value="TODO">Todo</option>
      <option value="IN_PROGRESS">In Progress</option>
      <option value="QA_TESTING">QA Testing</option>
      <option value="DONE">Done</option>
    </select>
  );
}

// ── Role color ────────────────────────────────────────────────────────────────
function roleColor(role) {
  return (
    {
      ADMIN: "bg-red-100 text-red-700",
      MANAGER: "bg-violet-100 text-violet-700",
      HR: "bg-amber-100 text-amber-700",
      EMPLOYEE: "bg-blue-100 text-blue-700",
    }[role] || "bg-slate-100 text-slate-600"
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function ProjectDetail({ initialProject, onBack, users = [] }) {
  const { user } = useAuth();
  const { projectId } = useParams();

  const [project, setProject] = useState(initialProject || null);
  const [tasks, setTasks] = useState(initialProject?.tasks || []);
  const [activeTab, setActiveTab] = useState("tasks");
  const [loading, setLoading] = useState(!initialProject);
  const [projectLoading, setProjectLoading] = useState(false);
  const [editingProject, setEditingProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [projectEmployees, setProjectEmployees] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [teamUpdating, setTeamUpdating] = useState({});
  const [addTaskForm, setAddTaskForm] = useState({
    title: "",
    description: "",
    assignees: [],
    priority: "Medium",
    dueDate: "",
    status: "TODO",
  });
  const [showAddTask, setShowAddTask] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [projectUsers, setProjectUsers] = useState([]);
  const [showCloneModal, setShowCloneModal] = useState(false);

  // 👇 NEW: Sprint support for Timeline
  const [sprints, setSprints] = useState([]);
  const [sprintsLoading, setSprintsLoading] = useState(false);
  const [sprintsCount, setSprintsCount] = useState(0);
  const [membersCount, setMembersCount] = useState(0);

  const [projectForm, setProjectForm] = useState({
    name: "",
    description: "",
    status: "Planning",
    priority: "Medium",
    startDate: "",
    endDate: "",
    projectLead: "",
  });

  const isLead = user?.role === "ADMIN" || user?.role === "PM";

  // ── Load project ────────────────────────────────────────────────────────────
  const loadProject = useCallback(async (idToLoad) => {
    if (!idToLoad) {
      console.warn("No project ID provided");
      return;
    }

    console.log("🔄 Loading project ID:", idToLoad);

    try {
      setProjectLoading(true);
      const res = await API.get(`/projects/${idToLoad}`);
      const loadedProject = res.data;

      console.log("✅ Loaded project:", loadedProject._id);

      // Validate loaded project matches expected ID
      if (loadedProject._id !== idToLoad) {
        console.error("ID mismatch:", {
          expected: idToLoad,
          actual: loadedProject._id,
        });
        toast.error("Project ID mismatch - reloading");
        return;
      }

      setProject(loadedProject);
      populateForm(loadedProject);
      setSelectedUsers(
        loadedProject.teamMembers.map((m) => m._id || m).filter(Boolean) || [],
      );
      setLoading(false);
    } catch (e) {
      console.error("❌ Project load failed:", e.response?.data || e);
      toast.error(e.response?.data?.message || "Failed to load project");
    } finally {
      setProjectLoading(false);
    }
  }, []);

  useEffect(() => {
    const idToLoad = projectId || initialProject?._id;
    if (idToLoad) {
      loadProject(idToLoad);
    }
  }, [projectId, loadProject]);

  // Validate project ID consistency
  useEffect(() => {
    if (project?._id && projectId && project._id !== projectId) {
      console.warn("🔄 ID mismatch detected - re-fetching:", {
        loaded: project._id,
        url: projectId,
      });
      loadProject(projectId);
    }
  }, [project?._id, projectId, loadProject]);

  const populateForm = (p) => {
    setProjectForm({
      name: p.name || "",
      description: p.description || "",
      status: p.status || "Planning",
      priority: p.priority || "Medium",
      startDate: p.startDate ? p.startDate.split("T")[0] : "",
      endDate: p.endDate ? p.endDate.split("T")[0] : "",
      projectLead: p.projectLead?._id || p.projectLead || "",
    });
  };

  // ── Load all users (for settings) ───────────────────────────────────────────
  useEffect(() => {
    if (!project?._id || !isLead) return;
    const loadUsers = async () => {
      try {
        setUsersLoading(true);
        const res = await API.get("/users");
        setProjectUsers(res.data || []);
        // 👇 Load project employees for task assignment dropdown
        if (project._id) {
          try {
            const empRes = await projectAPI.getProjectEmployees(project._id);
            setProjectEmployees(empRes.data || []);
          } catch (e) {
            console.error("Failed to load project employees:", e);
            setProjectEmployees([]);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setUsersLoading(false);
      }
    };
    loadUsers();
  }, [project?._id, isLead]);

  // Load sprints when project or tab changes
  useEffect(() => {
    if (!project?._id) return;

    const loadSprints = async () => {
      try {
        setSprintsLoading(true);

        const res = await projectAPI.getProjectSprints(project._id);

        const sprintData = res.data || res.sprints || [];

        setSprints(sprintData);
        setSprintsCount(sprintData.length);
      } catch (e) {
        console.error("Failed to load sprints:", e);
        setSprints([]);
        setSprintsCount(0);
      } finally {
        setSprintsLoading(false);
      }
    };

    loadSprints();
  }, [project?._id]);
  // Set counts when project loads
  useEffect(() => {
    if (project) {
      setMembersCount(project.teamMembers?.length || 0);
      setSprintsCount(project.sprints?.length || sprints.length || 0);
    }
  }, [project]);
  // load project wise task
  useEffect(() => {
    if (!project || !project._id) return;

    const loadTasks = async () => {
      try {
        console.log("Current Project ID:", project._id);

        const res = await projectAPI.getProjectTasks(project._id);
        const taskData = res.data?.data || res.data || [];
        console.log(
          "✅ Tasks loaded:",
          taskData.length,
          "for project",
          project._id,
        );
        if (taskData.length > 0) {
          console.log("First task:", taskData[0]);
        }
        setTasks(taskData);
      } catch (error) {
        console.error("Task load error:", error);
        toast.error("Failed to load project tasks");
        setTasks([]);
      }
    };

    loadTasks();
  }, [project?._id]);
  const handleAddTask = async (e) => {
    e.preventDefault();

    if (
      !addTaskForm.title.trim() ||
      !(addTaskForm.assignees || []).length ||
      !addTaskForm.dueDate
    ) {
      setTaskError("Please fill in all required fields");
      return;
    }

    setAddingTask(true);
    setTaskError("");

    try {
      const res = await API.post("/tasks", {
        title: addTaskForm.title,
        description: addTaskForm.description || "",
        projectId: project._id,
        assignees: addTaskForm.assignees || [],
        dueDate: addTaskForm.dueDate,
        priority: addTaskForm.priority,
        status: addTaskForm.status,
      });

      const created = res.data?.data || res.data;
      const taskRes = await API.get(`/tasks?projectId=${project._id}`);
      setTasks(taskRes.data.data || []);

      setAddTaskForm({
        title: "",
        description: "",
        assignees: [],
        priority: "Medium",
        dueDate: "",
        status: "TODO",
      });

      setShowAddTask(false);
    } catch (e) {
      console.error(e);
      setTaskError("Failed to create task. Please try again.");
    } finally {
      setAddingTask(false);
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      await API.put(`/tasks/${taskId}`, { status });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status } : t)),
      );
      toast.success("Task status updated successfully!");
    } catch (e) {
      console.error(e);
      toast.error(e.response?.data?.message || "Failed to update task status");
    }
  };

  // ── Project save ─────────────────────────────────────────────────────────────

  const handleSaveProject = async () => {
    setSaving(true);

    try {
      const res = await API.put(`/projects/${project._id}`, projectForm);

      const updatedProject = res.data?.project || res.data;

      if (!updatedProject) {
        throw new Error("Invalid response from server");
      }

      setProject(updatedProject);
      setEditingProject(false);
      setSaveSuccess(true);

      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // ── Team toggle ─────────────────────────────────────────────────────────────
  const toggleTeamMember = async (uid) => {
    if (!project?._id) {
      console.error("🚨 NO PROJECT ID - cannot update team");
      toast.error("Project not loaded");
      return;
    }

    const action = selectedUsers.includes(uid) ? "remove" : "add";
    const userName = projectUsers.find((u) => u._id === uid)?.name || "member";

    console.log("🔧 Toggle team:", { projectId: project._id, uid, action });

    setTeamUpdating((p) => ({ ...p, [uid]: true }));
    try {
      await projectAPI.updateTeamMember(project._id, { action, userId: uid });

      // 👇 REFETCH FULL PROJECT DATA for instant accurate refresh
      await loadProject(project._id);

      toast.success(
        action === "add"
          ? `Added ${userName} to project team`
          : `Removed ${userName} from project team`,
      );
    } catch (e) {
      console.error("Team update error:", e);
      toast.error("Failed to update team member");
      // Optional: refetch on error to reset optimistic state if any
      await loadProject(project._id);
    } finally {
      setTeamUpdating((p) => ({ ...p, [uid]: false }));
    }
  };

  // Default to tasks tab
  useEffect(() => {
    setActiveTab("tasks");
  }, []);

  // ── Analytics ────────────────────────────────────────────────────────────────
  const analytics = {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === "DONE").length,
    inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    high: tasks.filter((t) => t.priority === "High").length,
    medium: tasks.filter((t) => t.priority === "Medium").length,
    low: tasks.filter((t) => t.priority === "Low").length,
    rate:
      tasks.length > 0
        ? Math.round(
            (tasks.filter((t) => t.status === "DONE").length / tasks.length) *
              100,
          )
        : 0,
  };

  const today = new Date();

  const getAssigneeName = (a) => {
    if (typeof a === "object" && a?.name) return a.name;
    return (
      users.find((u) => u._id === a)?.name ||
      projectUsers.find((u) => u._id === a)?.name ||
      "—"
    );
  };

  const teamMembers =
    project?.teamMembers
      ?.map((m) => {
        if (typeof m === "object") return m;
        return (
          users.find((u) => u._id === m) ||
          projectUsers.find((u) => u._id === m)
        );
      })
      .filter(Boolean) || [];

  const projectLeadName =
    project?.projectLead?.name ||
    users.find((u) => u._id === project?.projectLead)?.name ||
    "Not assigned";

  if (loading || projectLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!project) {
    return (
      <div className="text-center py-24 text-slate-500 text-sm">
        Project not found
      </div>
    );
  }

  // New tab structure per plan
  const baseTabs = [
    { id: "overview", label: "Overview", Ic: Icon.Shield },
    { id: "sprints", label: "Sprints", Ic: Icon.Calendar },
    { id: "tasks", label: "Tasks", Ic: Icon.Tasks },
    { id: "timeline", label: "Timeline", Ic: Icon.Timeline },
    { id: "members", label: "Members", Ic: Icon.Users },
  ];

  const adminTabs = [
    { id: "analytics", label: "Analytics", Ic: Icon.Analytics },
  ];

  let tabs = [...baseTabs, ...(isLead ? adminTabs : [])];
  if (isLead) {
    tabs.push({ id: "edit", label: "Edit & Delete", Ic: Icon.Edit });
  }

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="min-h-screen bg-slate-50"
    >
      {/* ── Sticky header ───────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="px-6 py-3.5 flex items-center justify-between">
          {/* Back + title */}
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-slate-50"
            >
              <Icon.Back />
              Back
            </button>
            <div className="w-px h-5 bg-slate-200" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900">
                  {project.name}
                </h1>
                <Badge
                  label={project.status}
                  variant={getStatusVariant(project.status)}
                />
                <Badge
                  label={project.priority}
                  variant={getPriorityVariant(project.priority)}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1 max-w-md">
                {project.description}
              </p>
            </div>
          </div>
          {/* Quick stats */}
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            {(project.startDate || project.endDate) && (
              <div className="flex items-center gap-1">
                <Icon.Calendar />
                <span>
                  {project.startDate
                    ? new Date(project.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "—"}
                  {" → "}
                  {project.endDate
                    ? new Date(project.endDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "—"}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Icon.User />
              <span className="font-medium text-slate-700">
                {projectLeadName}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Icon.Users />
              <span>{teamMembers.length} members</span>
            </div>
            {isLead && (
              <button
                onClick={() => setShowCloneModal(true)}
                className="flex items-center gap-1.5 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm ml-auto"
                title="Clone this project"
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
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Clone
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Clone Modal */}
      {showCloneModal && (
        <CloneProjectModal
          isOpen={showCloneModal}
          onClose={() => setShowCloneModal(false)}
          sourceProject={project}
          onSuccess={() => {
            toast.success("Project cloned successfully!");
            setShowCloneModal(false);
          }}
        />
      )}

      {/* ── Metric strip ────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-4">
          {[
            { label: "Total Tasks", value: analytics.total, dark: true },
            {
              label: "Completed",
              value: analytics.completed,
              color: "text-emerald-600",
            },
            {
              label: "In Progress",
              value: analytics.inProgress,
              color: "text-blue-600",
            },
            { label: "Todo", value: analytics.todo, color: "text-slate-700" },
            {
              label: "Completion",
              value: `${analytics.rate}%`,
              color: "text-slate-700",
            },
            {
              label: "Team",
              value: teamMembers.length,
              color: "text-slate-700",
            },
          ].map((s, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 ${i > 0 ? "pl-4 border-l border-slate-200" : ""}`}
            >
              {s.dark ? (
                <span className="text-base font-bold text-slate-900">
                  {s.value}
                </span>
              ) : (
                <span className={`text-base font-bold ${s.color}`}>
                  {s.value}
                </span>
              )}
              <span className="text-[11px] text-slate-400">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tab bar ─────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 sticky top-[61px] z-10 px-6">
        <div className="flex gap-0">
          {tabs.map(({ id, label, Ic, onClick }) => (
            <button
              key={id}
              onClick={() => {
                if (onClick) {
                  onClick();
                } else {
                  setActiveTab(id);
                }
              }}
              className={`flex items-center gap-1.5 py-3 px-4 border-b-2 text-xs font-semibold transition ${
                activeTab === id
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Ic />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div className="px-6 py-5 max-w-6xl">
        {/* ── TASKS ──────────────────────────────────────────────────────── */}
        {activeTab === "tasks" && (
          <div className="space-y-4">
            {/* Action row */}
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                {tasks.length} task{tasks.length !== 1 ? "s" : ""} in this
                project
              </p>
              {isLead && (
                <button
                  onClick={() => {
                    setActiveTab("tasks");
                    setShowAddTask((v) => !v);
                    setTaskError("");
                  }}
                  className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Icon.Plus />
                  Add Task
                </button>
              )}
            </div>

            {/* Task table */}
            {tasks.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-14 text-center">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                  <Icon.Tasks />
                </div>
                <p className="text-sm font-semibold text-slate-600">
                  No tasks yet
                </p>
                <p className="text-xs text-slate-400 mt-1 mb-4">
                  Add tasks to track work in this project
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {[
                        "Task",
                        "Assignee",
                        "Priority",
                        "Due Date",
                        "Status",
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
                      return (
                        <tr
                          key={task._id}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${task.status === "DONE" ? "bg-emerald-500" : task.status === "IN_PROGRESS" ? "bg-blue-500" : "bg-slate-300"}`}
                              />
                              <span className="font-medium text-slate-800">
                                {task.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {task.assignees && task.assignees.length > 0 ? (
                                <>
                                  <div className="flex -space-x-1 mr-2">
                                    {task.assignees
                                      .slice(0, 2)
                                      .map((assignee, i) => {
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
                                  <span className="text-slate-600 text-xs">
                                    {task.assignees.length} assignee
                                    {task.assignees.length !== 1 ? "s" : ""}
                                  </span>
                                </>
                              ) : (
                                <span className="text-slate-500 text-xs">
                                  Unassigned
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              label={task.priority}
                              variant={getPriorityVariant(task.priority)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={
                                isOverdue
                                  ? "text-red-600 font-semibold"
                                  : "text-slate-500"
                              }
                            >
                              {new Date(task.dueDate).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )}
                              {isOverdue && (
                                <span className="block text-[10px] text-red-400">
                                  Overdue
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {isLead ? (
                              <StatusSelect
                                value={task.status}
                                onChange={(val) =>
                                  updateTaskStatus(task._id, val)
                                }
                              />
                            ) : (
                              <Badge
                                label={task.status.replace("_", " ")}
                                variant={getStatusVariant(task.status)}
                              />
                            )}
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

        {/* ── TIMELINE ───────────────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <div className="space-y-6 max-w-5xl">
            {/* Hero Project Info */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-slate-900 via-blue-600 to-emerald-500" />

              <div className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600">
                        <Icon.Folder />
                      </div>

                      <div>
                        <h2 className="text-xl font-bold text-slate-900">
                          {project.name}
                        </h2>

                        <p className="text-sm text-slate-400 mt-0.5">
                          Project Workspace
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed mt-5 max-w-3xl">
                      {project.description ||
                        "No project description has been added yet."}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-5">
                      <Badge
                        label={project.status}
                        variant={getStatusVariant(project.status)}
                      />

                      <Badge
                        label={project.priority}
                        variant={getPriorityVariant(project.priority)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 min-w-[280px]">
                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-[11px] uppercase font-semibold text-slate-400">
                        Start Date
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {project.startDate
                          ? new Date(project.startDate).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "Not Set"}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-[11px] uppercase font-semibold text-slate-400">
                        Deadline
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {project.endDate
                          ? new Date(project.endDate).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "Not Set"}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-[11px] uppercase font-semibold text-slate-400">
                        Project Lead
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {projectLeadName}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-[11px] uppercase font-semibold text-slate-400">
                        Team Size
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {membersCount} Members
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Insights Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs text-slate-400 font-semibold uppercase">
                  Total Tasks
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {analytics.total}
                </p>
                <p className="text-xs text-slate-500 mt-1">All project tasks</p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs text-slate-400 font-semibold uppercase">
                  Completed
                </p>
                <p className="text-3xl font-bold text-emerald-600 mt-2">
                  {analytics.completed}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Successfully delivered
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs text-slate-400 font-semibold uppercase">
                  Active Sprints
                </p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {sprintsCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Sprint cycles created
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs text-slate-400 font-semibold uppercase">
                  Completion
                </p>

                <div className="mt-3">
                  <DonutChart
                    value={analytics.completed}
                    total={analytics.total}
                  />
                </div>

                <p className="text-xs text-slate-500 mt-2">
                  {analytics.rate}% complete
                </p>
              </div>
            </div>

            {/* Progress Insights */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Task Progress */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-5">
                  Task Progress
                </h3>

                <div className="space-y-4">
                  <HBar
                    label="Todo"
                    count={analytics.todo}
                    total={analytics.total}
                    color="#94a3b8"
                  />

                  <HBar
                    label="In Progress"
                    count={analytics.inProgress}
                    total={analytics.total}
                    color="#3b82f6"
                  />

                  <HBar
                    label="Completed"
                    count={analytics.completed}
                    total={analytics.total}
                    color="#10b981"
                  />
                </div>
              </div>

              {/* Priority Insights */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-5">
                  Priority Insights
                </h3>

                <div className="space-y-4">
                  <HBar
                    label="High"
                    count={analytics.high}
                    total={analytics.total}
                    color="#ef4444"
                  />

                  <HBar
                    label="Medium"
                    count={analytics.medium}
                    total={analytics.total}
                    color="#f59e0b"
                  />

                  <HBar
                    label="Low"
                    count={analytics.low}
                    total={analytics.total}
                    color="#10b981"
                  />
                </div>
              </div>
            </div>

            {/* Summary Footer */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Project Insights
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                {analytics.rate >= 80
                  ? "Excellent progress. This project is moving strongly toward completion."
                  : analytics.rate >= 50
                    ? "Good momentum. Continue pushing active work to completion."
                    : analytics.total === 0
                      ? "No tasks created yet. Start planning deliverables and sprint execution."
                      : "Project needs attention. Review blockers and pending tasks."}
              </p>
            </div>
          </div>
        )}
        {/* ── SPRINTS ───────────────────────────────────────────── */}
        {activeTab === "sprints" && (
          <div className="max-w-4xl space-y-6">
            {sprintsLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : sprints.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Icon.Calendar />
                </div>

                <p className="text-sm font-bold text-slate-700">
                  No sprints created
                </p>

                <p className="text-xs text-slate-400 mt-1">
                  This project has no sprint planning yet
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between ">
                  <h3 className="text-sm font-bold text-slate-800 ">
                    Project Sprints
                    <span className="text-xs text-slate-400 pl-5">
                      {sprints.length} total
                    </span>
                  </h3>
                  {isLead && (
                    <button
                      onClick={() => {
                        setActiveTab("sprints");
                        setShowAddTask((v) => !v);
                        setTaskError("");
                      }}
                      className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                    >
                      <Icon.Plus />
                      Add Sprint
                    </button>
                  )}
                </div>

                {sprints.map((sprint) => {
                  const start = sprint.startDate
                    ? new Date(sprint.startDate)
                    : null;

                  const end = sprint.endDate ? new Date(sprint.endDate) : null;

                  const isOverdue =
                    end && end < today && sprint.status !== "Completed";

                  return (
                    <div
                      key={sprint._id}
                      className={`bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition ${
                        isOverdue ? "border-red-200" : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">
                            {sprint.name}
                          </h4>

                          {sprint.goal && (
                            <p className="text-xs text-slate-500 mt-1">
                              {sprint.goal}
                            </p>
                          )}
                        </div>

                        <Badge
                          label={sprint.status}
                          variant={getStatusVariant(sprint.status)}
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-slate-400 mb-1">Start Date</p>
                          <p className="font-semibold text-slate-700">
                            {start
                              ? start.toLocaleDateString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "Not Set"}
                          </p>
                        </div>

                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-slate-400 mb-1">End Date</p>
                          <p
                            className={`font-semibold ${
                              isOverdue ? "text-red-600" : "text-slate-700"
                            }`}
                          >
                            {end
                              ? end.toLocaleDateString("en-GB", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "Not Set"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* ── TIMELINE ─────────────────────────────────────────── */}
        {activeTab === "timeline" && (
          <div className="max-w-5xl space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Header */}
              <div className="border-b border-slate-100 px-6 py-4">
                <h3 className="text-base font-bold text-slate-800">
                  Project Timeline
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Project dates, sprint schedule and created tasks
                </p>
              </div>

              {/* Timeline */}
              <div className="p-6">
                <div className="relative ml-2 border-l-2 border-slate-200 space-y-6">
                  {/* Project Start */}
                  {project.startDate && (
                    <div className="relative pl-7">
                      <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-4 border-white bg-emerald-500 shadow-sm" />

                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Project Start
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {new Date(project.startDate).toLocaleDateString(
                          "en-GB",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </p>
                    </div>
                  )}

                  {/* Sprints */}
                  {sprints.map((sprint) => (
                    <div key={sprint._id} className="relative pl-7">
                      <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-4 border-white bg-blue-500 shadow-sm" />

                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Sprint
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {sprint.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {sprint.startDate
                          ? new Date(sprint.startDate).toLocaleDateString(
                              "en-GB",
                            )
                          : "—"}{" "}
                        →{" "}
                        {sprint.endDate
                          ? new Date(sprint.endDate).toLocaleDateString("en-GB")
                          : "—"}
                      </p>
                    </div>
                  ))}

                  {/* Tasks */}
                  {tasks.map((task) => (
                    <div key={task._id} className="relative pl-7">
                      <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-4 border-white bg-violet-500 shadow-sm" />

                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Task Created
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800">
                          {task.title}
                        </p>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            task.status === "DONE"
                              ? "bg-emerald-50 text-emerald-700"
                              : task.status === "IN_PROGRESS"
                                ? "bg-blue-50 text-blue-700"
                                : task.status === "QA_TESTING"
                                  ? "bg-violet-50 text-violet-700"
                                  : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {task.status?.replaceAll("_", " ")}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Due:{" "}
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString("en-GB")
                          : "No Date"}
                      </p>
                    </div>
                  ))}

                  {/* Project End */}
                  {project.endDate && (
                    <div className="relative pl-7">
                      <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-4 border-white bg-red-500 shadow-sm" />

                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Deadline
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {new Date(project.endDate).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {/* ── MEMBERS ─────────────────────────────────────────── */}
        {activeTab === "members" && (
          <div className="space-y-6">
            {/* Members Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Role Breakdown */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">
                  Team by Role
                </h4>
                <div className="space-y-3">
                  {Object.entries(
                    teamMembers.reduce((acc, member) => {
                      acc[member.role] = (acc[member.role] || 0) + 1;
                      return acc;
                    }, {}),
                  ).map(([role, count]) => (
                    <div
                      key={role}
                      className="flex items-center justify-between"
                    >
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${roleColor(role)}`}
                      >
                        {role}
                      </span>

                      <span className="font-bold text-slate-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Members */}
              <div className="bg-gradient-to-br from-emerald-50 to-blue-50 border border-slate-200 p-6 rounded-xl shadow-sm text-center">
                <div className="text-3xl font-bold bg-white w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                  {membersCount}
                </div>
                <div className="text-sm text-slate-600">Total Team Members</div>
              </div>
            </div>

            {/* Members Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-800">
                  Team Members ({membersCount})
                </h3>
              </div>
              {teamMembers.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Icon.Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-lg font-semibold">No team members yet</p>
                  <p className="text-sm mt-1">
                    Add members to collaborate on this project
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Member
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Joined
                        </th>
                        {isLead && (
                          <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Actions
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teamMembers.map((member) => (
                        <tr key={member._id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gradient-to-r from-slate-200 to-slate-300 rounded-full flex items-center justify-center">
                                <span className="font-bold text-slate-700 text-sm">
                                  {member.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <div className="font-medium text-sm text-slate-900">
                                  {member.name}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {member.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${roleColor(member.role)}`}
                            >
                              {member.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {member.createdAt
                              ? new Date(member.createdAt).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                  },
                                )
                              : "Recent"}
                          </td>
                          {isLead && (
                            <td className="px-6 py-4">
                              <button
                                onClick={() => {
                                  toast.custom((t) => (
                                    <div className="w-[360px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
                                      {/* Header */}
                                      <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                                          <Icon.Alert />
                                        </div>

                                        <div className="flex-1">
                                          <h3 className="text-sm font-bold text-slate-800">
                                            Remove Member
                                          </h3>

                                          <p className="mt-1 text-xs leading-5 text-slate-500">
                                            Remove{" "}
                                            <span className="font-semibold text-slate-700">
                                              {member.name}
                                            </span>{" "}
                                            from this project?
                                          </p>

                                          <p className="mt-1 text-[11px] text-slate-400">
                                            They can be added again later.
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
                                          onClick={() => {
                                            toast.dismiss(t);
                                            toggleTeamMember(member._id);
                                          }}
                                          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </div>
                                  ));
                                }}
                                className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50"
                                title="Remove from project"
                              >
                                <Icon.X />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
        {/* ---------------------Analytics----------------------------- */}
        {activeTab === "analytics" && (
          <div className="space-y-4 max-w-4xl">
            <div className="grid grid-cols-3 gap-4">
              {/* Donut */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
                <DonutChart
                  value={analytics.completed}
                  total={analytics.total}
                />
                <div className="space-y-2 flex-1">
                  {[
                    {
                      label: "Done",
                      val: analytics.completed,
                      color: "#0f172a",
                    },
                    {
                      label: "Active",
                      val: analytics.inProgress,
                      color: "#3b82f6",
                    },
                    { label: "Todo", val: analytics.todo, color: "#cbd5e1" },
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

              {/* By Status */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <p className="text-xs font-bold text-slate-700 mb-3">
                  By Status
                </p>
                <div className="space-y-3">
                  <HBar
                    label="Todo"
                    count={analytics.todo}
                    total={analytics.total}
                    color="#cbd5e1"
                  />
                  <HBar
                    label="In Progress"
                    count={analytics.inProgress}
                    total={analytics.total}
                    color="#3b82f6"
                  />
                  <HBar
                    label="Completed"
                    count={analytics.completed}
                    total={analytics.total}
                    color="#0f172a"
                  />
                </div>
              </div>

              {/* By Priority */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <p className="text-xs font-bold text-slate-700 mb-3">
                  By Priority
                </p>
                <div className="space-y-3">
                  <HBar
                    label="High"
                    count={analytics.high}
                    total={analytics.total}
                    color="#dc2626"
                  />
                  <HBar
                    label="Medium"
                    count={analytics.medium}
                    total={analytics.total}
                    color="#f59e0b"
                  />
                  <HBar
                    label="Low"
                    count={analytics.low}
                    total={analytics.total}
                    color="#94a3b8"
                  />
                </div>
              </div>
            </div>

            {/* Overdue */}
            {tasks.filter(
              (t) => new Date(t.dueDate) < today && t.status !== "DONE",
            ).length > 0 && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700">
                <Icon.Alert />
                <span className="font-bold">
                  {
                    tasks.filter(
                      (t) => new Date(t.dueDate) < today && t.status !== "DONE",
                    ).length
                  }
                </span>
                <span>
                  task
                  {tasks.filter(
                    (t) => new Date(t.dueDate) < today && t.status !== "DONE",
                  ).length > 1
                    ? "s are"
                    : " is"}{" "}
                  past due date.
                </span>
                <button
                  onClick={() => setActiveTab("timeline")}
                  className="ml-auto font-semibold hover:underline shrink-0"
                >
                  View Timeline →
                </button>
              </div>
            )}
          </div>
        )}
        {/* ── SETTINGS ───────────────────────────────────────────────────── */}
        {activeTab === "edit" && (
          <div className="max-w-2xl space-y-6">
            {/* Success message */}
            {saveSuccess && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-lg text-xs font-medium">
                <Icon.Check />
                Project saved successfully!
              </div>
            )}

            {/* ⚠️ DANGER: Delete Project */}
            {isLead && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <Icon.X />
                  </div>
                  <div>
                    <h3 className="font-bold text-red-800 text-sm">
                      Delete Project
                    </h3>
                    <p className="text-xs text-red-700 mt-1">
                      This action cannot be undone. All associated sprints and
                      tasks will also be deleted.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    toast.custom((t) => (
                      <div className="w-[380px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
                        {/* Header */}
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                            <Icon.Alert />
                          </div>

                          <div className="flex-1">
                            <h3 className="text-sm font-bold text-slate-800">
                              Delete Project
                            </h3>

                            <p className="mt-1 text-xs text-slate-500 leading-5">
                              Delete{" "}
                              <span className="font-semibold text-slate-700">
                                "{project.name}"
                              </span>{" "}
                              permanently?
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
                                await API.delete(`/projects/${project._id}`);

                                toast.success("Project deleted successfully!");

                                setTimeout(() => {
                                  window.location.href = "/projects";
                                }, 800);
                              } catch (e) {
                                toast.error(
                                  e.response?.data?.message ||
                                    "Failed to delete project",
                                );
                              }
                            }}
                            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ));
                  }}
                  className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow-md active:scale-[0.98]"
                >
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
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                    <path d="M9 6V4h6v2" />
                  </svg>
                  Permanently Delete Project
                </button>
              </div>
            )}

            {/* Project Edit Form */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Icon.Edit />
                  Edit Project Details
                </h3>
              </div>

              <div className="p-5 space-y-4">
                {/* Inline Edit Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Project Name *">
                    <input
                      className={inputCls}
                      value={projectForm.name}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, name: e.target.value })
                      }
                    />
                  </Field>

                  <Field label="Status">
                    <select
                      className={inputCls}
                      value={projectForm.status}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          status: e.target.value,
                        })
                      }
                    >
                      <option>Planning</option>
                      <option>Active</option>
                      <option>Completed</option>
                    </select>
                  </Field>

                  <Field label="Priority">
                    <select
                      className={inputCls}
                      value={projectForm.priority}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                    </select>
                  </Field>

                  <Field label="Project Lead">
                    <select
                      className={inputCls}
                      value={projectForm.projectLead}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          projectLead: e.target.value,
                        })
                      }
                    >
                      <option value="">No lead assigned</option>
                      {projectUsers
                        ?.filter((u) => ["PM", "ADMIN"].includes(u.role))
                        ?.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                    </select>
                  </Field>

                  <Field label="Start Date">
                    <input
                      type="date"
                      className={inputCls}
                      value={projectForm.startDate}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          startDate: e.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="End Date">
                    <input
                      type="date"
                      className={inputCls}
                      value={projectForm.endDate}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          endDate: e.target.value,
                        })
                      }
                    />
                  </Field>
                </div>

                <Field label="Description">
                  <textarea
                    rows="4"
                    className={`${inputCls} resize-none`}
                    placeholder="Describe the project goals and deliverables..."
                    value={projectForm.description}
                    onChange={(e) =>
                      setProjectForm({
                        ...projectForm,
                        description: e.target.value,
                      })
                    }
                  />
                </Field>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleSaveProject}
                    disabled={saving || !projectForm.name.trim()}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Icon.Save />
                        Update Project
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      populateForm(project);
                      setEditingProject(false);
                    }}
                    disabled={saving}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-6 rounded-lg transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>

            {/* 👇 Employee Management Section */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Icon.Users />
                  Manage Team & Employees
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Add/remove team members. Employees have special task
                  assignment permissions.
                </p>
              </div>

              {usersLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-slate-900/50 border-t-slate-900 rounded-full animate-spin" />
                  <span className="ml-2 text-sm text-slate-500">
                    Loading team...
                  </span>
                </div>
              ) : (
                <div className="p-5">
                  {/* Current Team */}
                  <div className="mb-6">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
                      <Icon.Users /> Current Team ({teamMembers.length})
                    </h4>
                    {teamMembers.length === 0 ? (
                      <div className="text-center py-8 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                        <Icon.Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500">No team members</p>
                        <p className="text-xs text-slate-400">
                          Add members below
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {teamMembers.map((member) => (
                          <div
                            key={member._id}
                            className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border hover:bg-slate-100 transition"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-slate-200 to-slate-300 flex items-center justify-center">
                                <span className="font-semibold text-slate-700 text-sm">
                                  {member.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-slate-800 text-sm">
                                  {member.name}
                                </p>
                                <span
                                  className={`text-xs px-2 py-1 rounded-full font-medium ${roleColor(member.role)}`}
                                >
                                  {member.role}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                toast.custom((t) => (
                                  <div className="w-[360px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
                                    {/* Header */}
                                    <div className="flex items-start gap-3">
                                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                                        <Icon.Alert />
                                      </div>

                                      <div className="flex-1">
                                        <h3 className="text-sm font-bold text-slate-800">
                                          Remove Member
                                        </h3>

                                        <p className="mt-1 text-xs leading-5 text-slate-500">
                                          Remove{" "}
                                          <span className="font-semibold text-slate-700">
                                            {member.name}
                                          </span>{" "}
                                          from this project?
                                        </p>

                                        <p className="mt-1 text-[11px] text-slate-400">
                                          They can be added again later.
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
                                        onClick={() => {
                                          toast.dismiss(t);
                                          toggleTeamMember(member._id);
                                        }}
                                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ));
                              }}
                              disabled={teamUpdating[member._id]}
                              className="ml-auto rounded-full bg-red-100 p-1.5 text-red-600 transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                              title={
                                teamUpdating[member._id]
                                  ? "Updating..."
                                  : "Remove from project"
                              }
                            >
                              {teamUpdating[member._id] ? (
                                <div className="mx-auto h-3 w-3 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
                              ) : (
                                <Icon.X />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Available Users */}
                  <div>
                    <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                        <Icon.Users />
                      </span>
                      Add New Members (
                      {
                        projectUsers.filter(
                          (u) => !selectedUsers.includes(u._id),
                        ).length
                      }
                      )
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {projectUsers
                        .filter((u) => !selectedUsers.includes(u._id))
                        .map((u) => (
                          <button
                            key={u._id}
                            onClick={() => toggleTeamMember(u._id)}
                            disabled={teamUpdating[u._id]}
                            className="group relative p-3 bg-gradient-to-br from-emerald-50 to-blue-50 border border-slate-200 hover:border-slate-300 rounded-lg hover:shadow-md transition-all hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed disabled:group-hover:scale-100"
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-slate-200 group-hover:from-emerald-200 flex items-center justify-center">
                                <span className="font-bold text-slate-700 text-xs">
                                  {u.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-slate-800 text-xs truncate">
                                  {u.name}
                                </p>
                                <span
                                  className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${roleColor(u.role)}`}
                                >
                                  {u.role}
                                </span>
                              </div>
                            </div>
                            {teamUpdating[u._id] ? (
                              <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center">
                                <div className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              </div>
                            ) : (
                              <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                <Icon.Plus />
                              </div>
                            )}
                          </button>
                        ))}
                      {projectUsers.filter(
                        (u) => !selectedUsers.includes(u._id),
                      ).length === 0 && (
                        <div className="col-span-full text-center py-8 text-slate-400">
                          <p className="text-sm">
                            ✅ All available users added
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
