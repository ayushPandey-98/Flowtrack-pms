import { useState, useEffect } from "react";
import { API, getSprintComments, addSprintComment } from "../services/api";
import { useAuth } from "../context/AuthContext";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Back: () => (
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
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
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
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Trash: () => (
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
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  ),
  Calendar: () => (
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
};

// ── Badge ─────────────────────────────────────────────────────────────────────
function Badge({ label, variant }) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    planning: "bg-violet-50 text-violet-700 border border-violet-200",
    completed: "bg-slate-100 text-slate-600 border border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${styles[variant] || styles.default}`}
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
export default function SprintDetail({
  initialSprint,
  onBack,
  projects,
  onSprintUpdated,
}) {
  const { user, hasRole } = useAuth();
  const [sprint, setSprint] = useState(initialSprint);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Comments state
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [form, setForm] = useState({
    name: initialSprint?.name || "",
    startDate: initialSprint?.startDate?.split("T")[0] || "",
    endDate: initialSprint?.endDate?.split("T")[0] || "",
    goal: initialSprint?.goal || "",
    status: initialSprint?.status || "Planning",
  });
  const [errors, setErrors] = useState({});

  // ✅ Validation
  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Sprint name is required";
    if (!form.startDate) e.startDate = "Start date is required";
    if (!form.endDate) e.endDate = "End date is required";

    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (start >= end) {
      e.endDate = "End date must be after start date";
    }

    // Project timeline validation
    if (project && project.startDate && start < new Date(project.startDate)) {
      e.startDate = `Start date cannot be before project start date (${new Date(project.startDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })})`;
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ✅ Update sprint
  const updateSprint = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await API.put(`/sprints/${sprint._id}`, form);
      setSprint(res.data.sprint);
      setIsEditing(false);
      setSuccessMsg("Sprint updated successfully!");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error(err);
      setErrors({
        submit: err.response?.data?.message || "Failed to update sprint",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Delete sprint
  const deleteSprint = async () => {
    setSubmitting(true);
    try {
      await API.delete(`/sprints/${sprint._id}`);
      setSuccessMsg("Sprint deleted successfully!");
      setTimeout(() => {
        onSprintUpdated();
      }, 1500);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to delete sprint");
    } finally {
      setSubmitting(false);
    }
  };

  // Fetch comments
  useEffect(() => {
    const fetchComments = async () => {
      if (!sprint?._id) return;
      try {
        setCommentsLoading(true);
        const res = await getSprintComments(sprint._id);
        setComments(res.data.data || res.data.comments || []);
      } catch (err) {
        console.error("Failed to load comments:", err);
      } finally {
        setCommentsLoading(false);
      }
    };
    fetchComments();
  }, [sprint?._id]);

  // Add comment
  const handleAddComment = async () => {
    if (!newComment.trim() || !sprint?._id) return;
    try {
      setCommentLoading(true);
      const res = await addSprintComment(sprint._id, newComment.trim());
      setComments(res.data.data || res.data.comments || []);
      setNewComment("");
    } catch (err) {
      console.error("Failed to add comment:", err);
      alert("Failed to post comment. Please try again.");
    } finally {
      setCommentLoading(false);
    }
  };

  // ✅ RBAC checks
  const canEdit = hasRole(["ADMIN", "PM"]);

  if (!sprint) return null;

  const project = projects.find((p) => p._id === sprint.projectId?._id);
  const startDate = new Date(sprint.startDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const endDate = new Date(sprint.endDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const endDateTime = new Date(sprint.endDate);
  const now = new Date();
  const timeDiff = endDateTime - now;
  const daysLeft =
    timeDiff > 0 ? Math.floor(timeDiff / (1000 * 60 * 60 * 24)) : 0;

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="max-w-4xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-slate-600 hover:text-slate-800 transition text-sm"
        >
          <Icon.Back /> Back to Sprints
        </button>
        {canEdit && (
          <div className="flex gap-2">
            {!isEditing && (
              <>
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setErrors({});
                  }}
                  className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
                >
                  <Icon.Edit /> Edit
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1.5 bg-red-600 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-red-700 transition"
                >
                  <Icon.Trash /> Delete
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Success message */}
      {successMsg && (
        <div className="mb-4 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-lg text-xs font-medium">
          <Icon.Check /> {successMsg}
        </div>
      )}

      {/* Main content */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header section */}
        <div className="px-6 py-5 border-b border-slate-100 bg-slate-50">
          <div className="flex items-start justify-between mb-3">
            <div>
              {isEditing ? (
                <input
                  type="text"
                  className={`${inputCls} text-lg font-bold mb-2`}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              ) : (
                <h1 className="text-xl font-bold text-slate-800">
                  {sprint.name}
                </h1>
              )}
              {!isEditing && project && (
                <p className="text-sm text-slate-500 mt-1">
                  Project: {project.name}
                </p>
              )}
            </div>
            {(isEditing || canEdit) && (
              <div>
                {isEditing ? (
                  <Field label="Status" error={errors.status}>
                    <select
                      className={inputCls}
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="Planning">Planning</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </Field>
                ) : (
                  <select
                    className="text-sm font-semibold px-2.5 py-1 border border-slate-200 rounded-md bg-white hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition"
                    value={sprint.status}
                    onChange={async (e) => {
                      try {
                        setSubmitting(true);
                        const res = await API.put(`/sprints/${sprint._id}`, {
                          status: e.target.value,
                        });
                        setSprint(res.data.sprint);
                        setSuccessMsg("Status updated!");
                        setTimeout(() => setSuccessMsg(""), 2000);
                      } catch (err) {
                        alert("Failed to update status");
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    disabled={submitting}
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6">
          {/* Goal */}
          <div>
            <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
              Goal
            </h3>
            {isEditing ? (
              <Field label="" error={errors.goal}>
                <textarea
                  className={`${inputCls} resize-none`}
                  placeholder="Sprint goal..."
                  rows="3"
                  value={form.goal}
                  onChange={(e) => setForm({ ...form, goal: e.target.value })}
                />
              </Field>
            ) : (
              <p className="text-sm text-slate-700">
                {sprint.goal || "No goal defined"}
              </p>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                <Icon.Calendar className="inline mr-1" /> Start Date
              </h3>
              {isEditing ? (
                <Field label="" error={errors.startDate}>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.startDate}
                    min={
                      project?.startDate ? project.startDate.split("T")[0] : ""
                    }
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                  />
                  {project?.startDate && (
                    <p className="text-[10px] text-slate-500 mt-1">
                      Project starts:{" "}
                      {new Date(project.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </Field>
              ) : (
                <p className="text-sm text-slate-700 font-medium">
                  {startDate}
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                <Icon.Calendar className="inline mr-1" /> End Date
              </h3>
              {isEditing ? (
                <Field label="" error={errors.endDate}>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                  />
                </Field>
              ) : (
                <p className="text-sm text-slate-700 font-medium">{endDate}</p>
              )}
            </div>
          </div>

          {/* Timeline info */}
          {!isEditing && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-xs text-slate-600 mb-1">
                <span className="font-semibold">Duration:</span>{" "}
                {Math.floor(
                  (endDateTime - new Date(sprint.startDate)) /
                    (1000 * 60 * 60 * 24),
                )}{" "}
                days
              </p>
              <p className="text-xs text-slate-600">
                <span className="font-semibold">Time remaining:</span>{" "}
                {daysLeft > 0 ? (
                  <span className="text-emerald-600 font-medium">
                    {daysLeft} days
                  </span>
                ) : sprint.status === "Completed" ? (
                  <span className="text-slate-600">Completed</span>
                ) : (
                  <span className="text-red-600 font-medium">
                    Overdue by {Math.abs(daysLeft)} days
                  </span>
                )}
              </p>
            </div>
          )}

          {/* Meta info */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Created by:{" "}
              <span className="font-medium text-slate-700">
                {sprint.createdBy?.name}
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Created on:{" "}
              <span className="font-medium text-slate-700">
                {new Date(sprint.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </p>
          </div>

          {/* Comments Section */}
          <div className="pt-6 border-t border-slate-100">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4 block">
              Comments ({comments.length})
            </label>

            {commentsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mr-2" />
                <span className="text-sm text-slate-500">
                  Loading comments...
                </span>
              </div>
            ) : (
              <>
                <div className="space-y-3 max-h-72 overflow-y-auto mb-4 pr-2">
                  {comments.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8 italic">
                      No comments yet. Be the first to add one!
                    </p>
                  ) : (
                    comments.map((comment) => (
                      <div
                        key={comment._id}
                        className="bg-slate-50 border border-slate-100 rounded-lg p-3"
                      >
                        <div className="flex items-start gap-2.5 mb-1.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center text-xs font-semibold text-slate-700 flex-shrink-0 mt-0.5">
                            {comment.user?.name?.charAt(0)?.toUpperCase() ||
                              "U"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-semibold text-sm text-slate-900 truncate">
                                {comment.user?.name || "Anonymous"}
                              </span>
                              {comment.user?.role && (
                                <span className="px-1.5 py-0.5 bg-slate-100 text-xs font-medium text-slate-700 rounded-full">
                                  {comment.user.role.replace("_", " ")}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              {new Date(comment.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm text-slate-800 ml-10">
                          {comment.text}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Add Comment Form */}
                <div className="border-t border-slate-200 pt-4">
                  <div className="flex gap-2 items-end">
                    <input
                      className="flex-1 border border-slate-200 bg-white px-3 py-2.5 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition resize-none"
                      placeholder="Add a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleAddComment();
                        }
                      }}
                      disabled={commentLoading}
                      rows={1}
                      style={{ minHeight: "44px" }}
                    />
                    <button
                      type="button"
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || commentLoading}
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap"
                    >
                      {commentLoading ? (
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        "Post"
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Edit form errors */}
          {isEditing && errors.submit && (
            <p className="text-[11px] text-red-500 bg-red-50 border border-red-200 p-2 rounded">
              {errors.submit}
            </p>
          )}

          {/* Edit actions */}
          {isEditing && (
            <div className="flex gap-2 pt-4 border-t border-slate-100">
              <button
                onClick={updateSprint}
                disabled={submitting}
                className="flex-1 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setForm({
                    name: sprint.name,
                    startDate: sprint.startDate.split("T")[0],
                    endDate: sprint.endDate.split("T")[0],
                    goal: sprint.goal,
                    status: sprint.status,
                  });
                  setErrors({});
                }}
                className="flex-1 bg-slate-100 text-slate-800 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 rounded-lg">
          <div className="bg-white rounded-xl shadow-lg max-w-sm mx-4 p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              Delete Sprint?
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete "
              <span className="font-semibold">{sprint.name}</span>"? This action
              cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 bg-slate-100 text-slate-800 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={deleteSprint}
                disabled={submitting}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {submitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
