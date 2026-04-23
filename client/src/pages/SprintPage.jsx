import { useState, useEffect } from "react";
import { API } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SprintDetail from "./SprintDetail";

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
  Target: () => (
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
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  Folder: () => (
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
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ),
  User: () => (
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
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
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
  Empty: () => (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
};

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    completed: "bg-slate-100 text-slate-600 border border-slate-200",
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
  const m = { Active: "active", Planning: "planning", Completed: "completed" };
  return m[s] || "default";
}

// ── Field wrapper ─────────────────────────────────────────────────────────────
function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}

const inputCls =
  "w-full border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition";

// ─────────────────────────────────────────────────────────────────────────────
export default function SprintPage() {
  const { user, hasRole } = useAuth();
  const [selectedSprint, setSelectedSprint] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [sprints, setSprints] = useState([]);
  const [projects, setProjects] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterProject, setFilterProject] = useState("All");

  const [form, setForm] = useState({
    name: "",
    projectId: "",
    startDate: "",
    endDate: "",
    goal: "",
  });
  const [errors, setErrors] = useState({});

  // ✅ Fetch sprints and projects
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sprintsRes, projectsRes] = await Promise.all([
        API.get("/sprints"),
        API.get("/projects"),
      ]);
   setSprints(
        Array.isArray(sprintsRes.data)
          ? sprintsRes.data
          : Array.isArray(sprintsRes.data?.data)
            ? sprintsRes.data.data
            : Array.isArray(sprintsRes.data?.sprints)
              ? sprintsRes.data.sprints
              : [],
      );
      setProjects(projectsRes.data || []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Validation
  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Sprint name is required";
    if (!form.projectId) e.projectId = "Project is required";
    if (!form.startDate) e.startDate = "Start date is required";
    if (!form.endDate) e.endDate = "End date is required";

    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (start >= end) {
      e.endDate = "End date must be after start date";
    }

    // Project timeline validation - PROJECT START DATE only
    const projectMin = selectedProject?.startDate ? new Date(selectedProject.startDate) : new Date('1970-01-01');
    if (start < projectMin) {
      e.startDate = `Start date cannot be before project start date (${projectMin.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })})`
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ✅ Create sprint
  const createSprint = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await API.post("/sprints", form);
      setSuccessMsg("Sprint created successfully!");
      setForm({
        name: "",
        projectId: "",
        startDate: "",
        endDate: "",
        goal: "",
      });
      setErrors({});
      setShowForm(false);
      fetchData();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error(err);
      setErrors({
        submit: err.response?.data?.message || "Failed to create sprint",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ RBAC check
  const canManage = hasRole(["ADMIN", "PM"]);
  const selectedProject = projects.find(p => p._id === form.projectId);
  
  // Validate with PROJECT START DATE only (not creation date)
  const projectMinDateStr = selectedProject?.startDate 
    ? new Date(selectedProject.startDate).toISOString().split('T')[0]
    : '';

  // ✅ Filter sprints
  const filteredSprints = sprints.filter((sprint) => {
    let matches = true;
    if (filterStatus !== "All")
      matches = matches && sprint.status === filterStatus;
    if (filterProject !== "All")
      matches = matches && sprint.projectId._id === filterProject;
    return matches;
  });

  // ✅ Detail view
  if (selectedSprint) {
    return (
      <SprintDetail
        initialSprint={sprints.find((s) => s._id === selectedSprint)}
        onBack={() => setSelectedSprint(null)}
        projects={projects}
        onSprintUpdated={() => {
          fetchData();
          setSelectedSprint(null);
        }}
      />
    );
  }

  // ✅ Main list view
return (
  <div
    style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
    className="max-w-7xl mx-auto"
  >
    {/* Header */}
    <div className="flex items-center justify-between mb-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          All Sprints
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {filteredSprints.length} sprint
          {filteredSprints.length !== 1 ? "s" : ""}
        </p>
      </div>

      {canManage && (
        <button
          onClick={() => {
            setShowForm(true);
            setErrors({});
          }}
          className="px-4 h-10 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-black transition"
        >
          + New Sprint
        </button>
      )}
    </div>

    {/* Success */}
    {successMsg && (
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
        {successMsg}
      </div>
    )}

    {/* Filters */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
      <select
        value={filterStatus}
        onChange={(e) => setFilterStatus(e.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
      >
        <option value="All">All Status</option>
        <option value="Planning">Planning</option>
        <option value="Active">Active</option>
        <option value="Completed">Completed</option>
      </select>

      <select
        value={filterProject}
        onChange={(e) => setFilterProject(e.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
      >
        <option value="All">All Projects</option>

        {projects.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>

    {/* Content */}
    {loading ? (
      <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-sm text-slate-400">
        Loading sprints...
      </div>
    ) : filteredSprints.length === 0 ? (
      <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">
        <p className="text-sm font-semibold text-slate-700">
          No sprints found
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Create your first sprint
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredSprints.map((sprint) => {
          const project = projects.find(
            (p) => p._id === sprint.projectId?._id
          );

          const startDate = new Date(
            sprint.startDate
          ).toLocaleDateString("en-US", {
             year: "numeric",
            month: "short",
            day: "numeric",
          });

          const endDate = new Date(
            sprint.endDate
          ).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });

          const daysLeft = Math.ceil(
            (new Date(sprint.endDate) - new Date()) /
              (1000 * 60 * 60 * 24)
          );

          const statusColor =
            sprint.status === "Completed"
              ? "bg-emerald-50 text-emerald-700"
              : sprint.status === "Active"
              ? "bg-blue-50 text-blue-700"
              : "bg-amber-50 text-amber-700";

          return (
            <div
              key={sprint._id}
              onClick={() =>
                setSelectedSprint(sprint._id)
              }
              className="rounded-2xl border border-slate-200 bg-white p-5 cursor-pointer hover:border-slate-300 transition"
            >
              {/* Top */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {sprint.name}
                  </h3>

                  {project && (
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {project.name}
                    </p>
                  )}
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusColor}`}
                >
                  {sprint.status}
                </span>
              </div>

              {/* Goal */}
              <div className="mt-4 min-h-[42px]">
                <p className="text-sm text-slate-600 line-clamp-2 leading-6">
                  {sprint.goal || "No sprint goal added"}
                </p>
              </div>

              {/* Dates */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">
                    Start
                  </p>
                  <p className="text-sm font-bold text-slate-800 mt-1">
                    {startDate}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <p className="text-[10px] uppercase font-semibold text-slate-400">
                    End
                  </p>
                  <p className="text-sm font-bold text-slate-800 mt-1">
                    {endDate}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Timeline
                </span>

                <span
                  className={`text-xs font-semibold ${
                    daysLeft > 0
                      ? "text-slate-700"
                      : "text-red-600"
                  }`}
                >
                  {daysLeft > 0
                    ? `${daysLeft} days left`
                    : "Overdue"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    )}
    {/* Sprint Creation Modal - Fixed the missing form UI */}
 {showForm && (
  <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
    <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 max-h-[95vh] flex flex-col overflow-hidden">
      
      {/* Header */}
      <div className="px-5 sm:px-6 py-4 border-b border-slate-100 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Icon.Calendar />
              New Sprint
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Create a sprint for your selected project
            </p>
          </div>

          <button
            onClick={() => {
              setShowForm(false);
              setErrors({});
            }}
            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition shrink-0"
          >
            <Icon.X />
          </button>
        </div>
      </div>

      {/* Scroll Body */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
        {errors.submit && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {errors.submit}
          </div>
        )}

        {/* Sprint Name */}
        <Field label="Sprint Name" error={errors.name}>
          <input
            type="text"
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
            placeholder="Sprint 1 - Authentication"
            className={inputCls}
            autoFocus
          />
        </Field>

        {/* Project */}
        <Field label="Project" error={errors.projectId}>
          <select
            value={form.projectId}
            onChange={(e) =>
              setForm({ ...form, projectId: e.target.value })
            }
            className={inputCls}
          >
            <option value="">Choose project...</option>

            {projects.map((project) => (
              <option
                key={project._id}
                value={project._id}
              >
                {project.name}
              </option>
            ))}
          </select>

          {selectedProject?.startDate && (
            <p className="text-xs text-slate-500 mt-2">
              Project starts on{" "}
              <span className="font-semibold text-slate-700">
                {new Date(
                  selectedProject.startDate
                ).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </p>
          )}
        </Field>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Start Date"
            error={errors.startDate}
          >
            <input
              type="date"
              min={projectMinDateStr}
              value={form.startDate}
              onChange={(e) =>
                setForm({
                  ...form,
                  startDate: e.target.value,
                })
              }
              className={inputCls}
            />
          </Field>

          <Field
            label="End Date"
            error={errors.endDate}
          >
            <input
              type="date"
              min={form.startDate}
              value={form.endDate}
              onChange={(e) =>
                setForm({
                  ...form,
                  endDate: e.target.value,
                })
              }
              className={inputCls}
            />
          </Field>
        </div>

        {/* Goal */}
        <Field label="Goal">
          <textarea
            rows="3"
            value={form.goal}
            onChange={(e) =>
              setForm({ ...form, goal: e.target.value })
            }
            placeholder="Main sprint objective (optional)"
            className={`${inputCls} resize-none min-h-[90px]`}
          />
        </Field>
      </div>

      {/* Footer */}
      <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50 shrink-0">
        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setForm({
                name: "",
                projectId: "",
                startDate: "",
                endDate: "",
                goal: "",
              });
              setErrors({});
            }}
            disabled={submitting}
            className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 w-full sm:w-auto"
          >
            Cancel
          </button>

          <button
            onClick={createSprint}
            disabled={submitting}
            className="h-11 px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-black transition flex items-center justify-center gap-2 disabled:opacity-50 w-full sm:w-auto whitespace-nowrap"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-r-white rounded-full animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Icon.Plus />
                Create Sprint
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  </div>
)}
  </div>
);
}