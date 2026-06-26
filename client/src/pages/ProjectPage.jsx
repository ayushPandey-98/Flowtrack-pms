import { useState, useEffect } from "react";
import { API, DATA_MUTATED_EVENT } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import ProjectDetail from "./ProjectDetail";
import CloneProjectModal from "../components/CloneProjectModal.jsx";
import { useAppDispatch, useAppSelector } from "../store/hooks.js";
import {
  fetchProjects,
  fetchUsers,
  selectProjects,
  selectUsers,
} from "../store/sharedDataSlice.js";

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
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ),
};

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
      className={`inline-block px-2 py-0.5 text-[10px] font-medium rounded ${styles[variant] || styles.default}`}
    >
      {label}
    </span>
  );
}

function getStatusVariant(s) {
  const m = { Active: "active", Planning: "planning", Completed: "completed" };
  return m[s] || "default";
}
function getPriorityVariant(p) {
  const m = { High: "high", Medium: "medium", Low: "low" };
  return m[p] || "default";
}

function getUserName(value, users) {
  if (!value) return "";
  if (typeof value === "object") {
    return value.name || users.find((u) => u._id === value._id)?.name || "";
  }
  return users.find((u) => u._id === value)?.name || "";
}

function formatProjectDate(value) {
  if (!value) return "Not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
export default function ProjectsPage({ onRefresh }) {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const projects = useAppSelector(selectProjects);
  const users = useAppSelector(selectUsers);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    status: "Planning",
    priority: "Medium",
    startDate: "",
    endDate: "",
    projectLead: "",
    teamMembers: [],
  });
  const [errors, setErrors] = useState({});
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [selectedForClone, setSelectedForClone] = useState(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [mutationVersion, setMutationVersion] = useState(0);
  const canCreate = user?.role === "ADMIN" || user?.role === "PM";
  const canClone = canCreate;
  const refreshProjects = (force = false) => dispatch(fetchProjects({ force }));

  useEffect(() => {
    dispatch(fetchProjects({ force: mutationVersion > 0 }));
  }, [dispatch, mutationVersion]);

  useEffect(() => {
    if (canCreate) {
      dispatch(fetchUsers({ force: mutationVersion > 0 }));
    }
  }, [canCreate, dispatch, mutationVersion]);

  useEffect(() => {
    const handleDataMutation = () =>
      setMutationVersion((version) => version + 1);

    window.addEventListener(DATA_MUTATED_EVENT, handleDataMutation);
    return () =>
      window.removeEventListener(DATA_MUTATED_EVENT, handleDataMutation);
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Project name is required";
    if (!form.description.trim()) e.description = "Description is required";
    if (!form.startDate) e.startDate = "Start date is required";
    if (!form.endDate) e.endDate = "End date is required";
    if (form.teamMembers.length === 0)
      e.teamMembers = "Select at least 1 member";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const createProject = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await API.post("/projects", form);
      setSuccessMsg("Project created successfully!");
      setForm({
        name: "",
        description: "",
        status: "Planning",
        priority: "Medium",
        startDate: "",
        endDate: "",
        projectLead: "",
        teamMembers: [],
      });
      setErrors({});
      setShowForm(false);
      await refreshProjects(true);
      if (onRefresh) onRefresh();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error(err);
      setErrors({ submit: "Failed to create project. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  if (selectedProject) {
    return (
      <ProtectedRoute allowedRoles={["PM", "ADMIN", "DEVELOPER", "QA"]}>
        <ProjectDetail
          initialProject={projects.find((p) => p._id === selectedProject)}
          onBack={() => setSelectedProject(null)}
          users={users}
        />
      </ProtectedRoute>
    );
  }

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="w-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-6"
    >
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-800">All Projects</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {projects.length} project{projects.length !== 1 ? "s" : ""} total
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setShowForm(true);
              setErrors({});
            }}
            className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
          >
            <Icon.Plus />
            New Project
          </button>
        )}
      </div>

      {/* Success toast */}
      {successMsg && (
        <div className="mb-4 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-lg text-xs font-medium">
          <Icon.Check />
          {successMsg}
        </div>
      )}

      {/* Create form (slide-in panel style) */}
      {showForm && (
        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Create New Project
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage project details, lead & team members
              </p>
            </div>

            <button
              onClick={() => {
                setShowForm(false);
                setErrors({});
              }}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
            >
              <Icon.X />
            </button>
          </div>

          <div className="p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Project Name */}
              <Field label="Project Name" error={errors.name}>
                <input
                  className={inputCls}
                  placeholder="e.g. Website Redesign"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>

              {/* Status */}
              <Field label="Status">
                <select
                  className={inputCls}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option>Planning</option>
                  <option>Active</option>
                  <option>Completed</option>
                </select>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-2">
                {/* Priority */}
                <Field label="Priority">
                  <select
                    className={inputCls}
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </Field>

                {/* Start Date */}
                <Field label="Start Date" error={errors.startDate}>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                  />
                </Field>

                {/* End Date */}
                <Field label="End Date" error={errors.endDate}>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                  />
                </Field>
              </div>
              {/* Description */}
              <div className="md:col-span-2">
                <Field label="Description" error={errors.description}>
                  <div className="relative">
                    <textarea
                      rows={4}
                      maxLength={500}
                      placeholder="Write short project description..."
                      value={form.description}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          description: e.target.value,
                        })
                      }
                      className="
                  w-full resize-none rounded-2xl border border-slate-200
                  bg-white px-4 py-3 text-[13px] leading-6 text-slate-700
                  placeholder:text-slate-400
                  focus:border-slate-300 focus:outline-none
                  focus:ring-2 focus:ring-slate-100
                  transition-all
                "
                    />

                    <div className="absolute bottom-3 right-3 text-[10px] text-slate-400">
                      {form.description.length}/500
                    </div>
                  </div>
                </Field>
              </div>

              {/* Project Lead */}
              <div>
                <Field label="Project Lead">
                  {(() => {
                    const leadUsers = users.filter(
                      (u) => u.role === "PM" || u.role === "ADMIN",
                    );

                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        {/* Search */}
                        <div className="relative mb-2">
                          <input
                            type="text"
                            placeholder="Search lead..."
                            value={leadSearch}
                            onChange={(e) => setLeadSearch(e.target.value)}
                            className="
                h-8 w-full rounded-lg border border-slate-200
                bg-slate-50 pl-8 pr-3 text-[11px]
                text-slate-700 placeholder:text-slate-400
                focus:outline-none focus:ring-2
                focus:ring-slate-100
              "
                          />

                          <svg
                            className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                          </svg>
                        </div>

                        {/* Lead List */}
                        <div className="max-h-44 space-y-1 overflow-y-auto">
                          {leadUsers
                            .filter((u) => {
                              if (!leadSearch.trim()) return true;

                              const q = leadSearch.toLowerCase();

                              return (
                                u.name?.toLowerCase().includes(q) ||
                                u.email?.toLowerCase().includes(q)
                              );
                            })
                            .map((u) => (
                              <label
                                key={u._id}
                                className={`
                    flex cursor-pointer items-center justify-between
                    rounded-lg border px-2.5 py-2 transition
                    hover:bg-slate-50
                    ${
                      form.projectLead === u._id
                        ? "border-slate-300 bg-slate-50"
                        : "border-slate-100"
                    }
                  `}
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <input
                                    type="radio"
                                    checked={form.projectLead === u._id}
                                    onChange={() =>
                                      setForm({
                                        ...form,
                                        projectLead: u._id,
                                      })
                                    }
                                    className="h-3 w-3"
                                  />

                                  <div
                                    className="
                        flex h-7 w-7 items-center justify-center
                        rounded-full bg-slate-800
                        text-[10px] font-bold text-white
                      "
                                  >
                                    {u.name?.charAt(0)?.toUpperCase()}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="truncate text-[11px] font-semibold text-slate-700">
                                      {u.name}
                                    </p>

                                    <p className="truncate text-[9px] text-slate-400">
                                      {u.email}
                                    </p>
                                  </div>
                                </div>

                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[8px] font-semibold text-slate-600">
                                  {u.role}
                                </span>
                              </label>
                            ))}
                        </div>
                      </div>
                    );
                  })()}
                </Field>
              </div>

              {/* Team Members */}
              <div>
                <Field
                  label={`Team Members (${
                    users.filter(
                      (u) =>
                        u.role === "DEVELOPER" ||
                        u.role === "QA" ||
                        u.role === "PM",
                    ).length
                  })`}
                  error={errors.teamMembers}
                >
                  {(() => {
                    const availableUsers = users.filter(
                      (u) =>
                        u.role === "DEVELOPER" ||
                        u.role === "QA" ||
                        u.role === "PM",
                    );

                    const allSelected =
                      availableUsers.length > 0 &&
                      form.teamMembers.length === availableUsers.length;

                    const toggleMember = (id) => {
                      const exists = form.teamMembers.includes(id);

                      if (exists) {
                        setForm({
                          ...form,
                          teamMembers: form.teamMembers.filter((m) => m !== id),
                        });
                      } else {
                        setForm({
                          ...form,
                          teamMembers: [...form.teamMembers, id],
                        });
                      }
                    };

                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        {/* Top */}
                        <div className="mb-2 flex items-center justify-between">
                          <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                            <input
                              type="checkbox"
                              checked={allSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setForm({
                                    ...form,
                                    teamMembers: availableUsers.map(
                                      (u) => u._id,
                                    ),
                                  });
                                } else {
                                  setForm({
                                    ...form,
                                    teamMembers: [],
                                  });
                                }
                              }}
                              className="h-3 w-3"
                            />
                            Select All
                          </label>

                          <span className="rounded bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-600">
                            {form.teamMembers.length} Selected
                          </span>
                        </div>

                        {/* Search */}
                        <div className="relative mb-2">
                          <input
                            type="text"
                            placeholder="Search member..."
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            className="
                h-8 w-full rounded-lg border border-slate-200
                bg-slate-50 pl-8 pr-3 text-[11px]
                text-slate-700 placeholder:text-slate-400
                focus:outline-none focus:ring-2
                focus:ring-slate-100
              "
                          />

                          <svg
                            className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                          </svg>
                        </div>

                        {/* Members */}
                        <div className="max-h-52 space-y-1 overflow-y-auto">
                          {availableUsers
                            .filter((u) => {
                              if (!memberSearch.trim()) return true;

                              const q = memberSearch.toLowerCase();

                              return (
                                u.name?.toLowerCase().includes(q) ||
                                u.email?.toLowerCase().includes(q) ||
                                u.role?.toLowerCase().includes(q)
                              );
                            })
                            .map((u) => {
                              const checked = form.teamMembers.includes(u._id);

                              return (
                                <label
                                  key={u._id}
                                  className={`
                      flex cursor-pointer items-center justify-between
                      rounded-lg border px-2.5 py-2 transition
                      hover:bg-slate-50
                      ${
                        checked
                          ? "border-slate-300 bg-slate-50"
                          : "border-slate-100"
                      }
                    `}
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleMember(u._id)}
                                      className="h-3 w-3"
                                    />

                                    <div
                                      className={`
                          flex h-7 w-7 items-center justify-center
                          rounded-full text-[10px]
                          font-bold text-white
                          ${
                            u.role === "QA"
                              ? "bg-purple-500"
                              : u.role === "PM"
                                ? "bg-blue-500"
                                : "bg-slate-700"
                          }
                        `}
                                    >
                                      {u.name?.charAt(0)?.toUpperCase()}
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate text-[11px] font-semibold text-slate-700">
                                        {u.name}
                                      </p>

                                      <p className="truncate text-[9px] text-slate-400">
                                        {u.email}
                                      </p>
                                    </div>
                                  </div>

                                  <span
                                    className={`
                        rounded px-1.5 py-0.5 text-[8px]
                        font-semibold
                        ${
                          u.role === "QA"
                            ? "bg-purple-50 text-purple-700"
                            : u.role === "PM"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-100 text-slate-700"
                        }
                      `}
                                  >
                                    {u.role}
                                  </span>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    );
                  })()}
                </Field>
              </div>
            </div>

            {/* Error */}
            {errors.submit && (
              <p className="mt-3 text-xs text-red-500">{errors.submit}</p>
            )}

            {/* Actions */}
            <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
              <button
                onClick={createProject}
                disabled={submitting}
                className="
            flex items-center gap-2 rounded-xl
            bg-slate-900 px-5 py-2.5
            text-xs font-semibold text-white
            transition hover:bg-slate-800
            disabled:opacity-60
          "
              >
                {submitting ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Icon.Check />
                )}

                {submitting ? "Creating..." : "Create Project"}
              </button>

              <button
                onClick={() => {
                  setShowForm(false);
                  setErrors({});
                }}
                className="
            rounded-xl bg-slate-100 px-5 py-2.5
            text-xs font-semibold text-slate-700
            transition hover:bg-slate-200
          "
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Projects grid */}
      {projects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center shadow-sm">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
            <Icon.Empty />
          </div>

          <p className="text-base font-bold text-slate-700">No projects yet</p>

          <p className="text-sm text-slate-400 mt-1 mb-5">
            Start managing work by creating your first project
          </p>

          {canCreate && (
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 bg-slate-900 text-white px-3 py-2.5 rounded-xl text-sm font-semibold"
            >
              <Icon.Plus />
              Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid  grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const leadName = getUserName(p.projectLead, users);
            const leadInitial = leadName?.charAt(0)?.toUpperCase() || "N";
            const startDate = formatProjectDate(p.startDate);
            const endDate = formatProjectDate(p.endDate);

            return (
              <div key={p._id} className="relative">
                <div
                  onClick={() => setSelectedProject(p._id)}
                  className="bg-gray-100 rounded-2xl border border-slate-200 shadow-sm transition cursor-pointer overflow-hidden"
                >
                  {/* Clone Button */}
                  {canClone && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedForClone(p);
                        setShowCloneModal(true);
                      }}
                      className="absolute top-3 right-3 px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 rounded-xl border border-slate-200"
                    >
                      Clone
                    </button>
                  )}

                  {/* Content */}
                  <div className="p-4">
                    {/* Title */}
                    <h3 className="text-sm font-bold text-slate-800 pr-16 line-clamp-1">
                      {p.name}
                    </h3>

                    {/* Description */}
                    <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-5 min-h-[38px]">
                      {p.description || "No description available"}
                    </p>
                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mt-0">
                      <Badge
                        label={p.status}
                        variant={getStatusVariant(p.status)}
                      />

                      <Badge
                        label={p.priority}
                        variant={getPriorityVariant(p.priority)}
                      />
                    </div>
                    {/* Lead */}
                    <div className="mt-4 flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-[11px] font-semibold text-slate-600">
                        {leadInitial}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          Lead
                        </p>
                        <p className="text-xs font-medium text-slate-700 truncate">
                          {leadName || "Not Assigned"}
                        </p>
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-slate-400">
                          <Icon.Calendar />
                          Start
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-700">
                          {startDate}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-slate-400">
                          <Icon.Calendar />
                          End
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-700">
                          {endDate}
                        </p>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        View details
                      </span>

                      <span className="text-[11px] font-semibold text-slate-700">
                        Open →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCloneModal && selectedForClone && (
        <CloneProjectModal
          isOpen={showCloneModal}
          onClose={() => {
            setShowCloneModal(false);
            setSelectedForClone(null);
          }}
          sourceProject={selectedForClone}
          onSuccess={() => refreshProjects(true)}
        />
      )}
    </div>
  );
}
