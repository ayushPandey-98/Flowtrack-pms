// src/components/bugUtils.jsx

import React from "react";
import { toast } from "sonner";
import { API } from "../services/api";
import Icons from "./Icons.jsx";


// ================= SEVERITY CONFIG =================
export const SEVERITY = {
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

// ================= STATUS STYLES =================
export const STATUS_STYLES = {
  OPEN: "bg-red-50 text-red-700 border border-red-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border border-blue-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  WONT_FIX: "bg-slate-100 text-slate-600 border border-slate-200",
};

// ================= BUG STATUS SELECT =================
export function StatusSelect({ value, onChange }) {
  return (
    <div className="relative inline-block">
      <select
        value={value || "OPEN"}
        onChange={(e) => onChange(e.target.value)}
        className={`text-[11px] font-semibold border rounded px-2 py-1 pr-6 cursor-pointer focus:outline-none appearance-none ${
          STATUS_STYLES[value] || STATUS_STYLES.OPEN
        }`}
      >
        <option value="OPEN">Open</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="RESOLVED">Resolved</option>
        <option value="WONT_FIX">Won't Fix</option>
      </select>

      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-60">
        <ChevronDownIcon />
      </div>
    </div>
  );
}

// ================= FIELD WRAPPER =================
export function Field({ label, required = false, children }) {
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

// ================= BUG ICON =================
export function BugIcon({ className = "" }) {
  return (
    <svg
      className={className}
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
  );
}

// ================= CHEVRON DOWN =================
export function ChevronDownIcon() {
  return (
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
  );
}

// ================= COMMON INPUT CLASS =================
export const inputCls =
  "w-full border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder-slate-400 transition";

// ================= BUG DETAIL MODAL =================
export function BugDetailModal({
  bug,
  isOpen,
  onClose,
  onDelete,
  canDelete,
  canEdit = false,
  onUpdateBug,
}) {
  const [draft, setDraft] = React.useState({
    title: "",
    description: "",
    severity: "MEDIUM",
    status: "OPEN",
  });
  const [isEditing, setIsEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    if (!bug) return;
    setDraft({
      title: bug.title || "",
      description: bug.description || "",
      severity: bug.severity || "MEDIUM",
      status: bug.status || "OPEN",
    });
    setIsEditing(false);
  }, [bug]);

  const handleSave = async () => {
    if (!canEdit || !bug?._id) return;
    setSaving(true);
    try {
      const res = await API.put(`/bugs/${bug._id}`, {
        title: draft.title,
        description: draft.description,
        severity: draft.severity,
        status: draft.status,
      });
      const updated = res.data?.data || res.data;
      if (onUpdateBug) onUpdateBug(updated);
      setIsEditing(false);
      toast.success("Bug updated successfully");
    } catch (e) {
      const msg =
        e?.response?.data?.message || e?.message || "Failed to update bug";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !bug) return null;

  const sev = SEVERITY[bug.severity] || SEVERITY.MEDIUM;
  const statusStyle = STATUS_STYLES[bug.status] || STATUS_STYLES.OPEN;

  // NOTE: don’t gate Edit button further in this component.
  // Permission is calculated by parent and canEdit may be true even if
  // reportedBy is missing in the list response.
  const handleDelete = () => {
    toast.custom((t) => (
      <div className="w-[390px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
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
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-bold text-slate-800">Delete Bug</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Are you sure you want to delete
              <span className="font-semibold text-slate-700">
                {" "}
                "{bug.title}"
              </span>
              ?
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
            onClick={() => {
              toast.dismiss(t);
              onDelete(bug._id);
            }}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
          >
            Delete
          </button>
        </div>
      </div>
    ));
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto animate-[fadeIn_0.2s_ease-out]">
        {/* Header accent bar */}
        <div className={`h-1.5 w-full ${sev.bar} rounded-t-2xl`} />

        <div className="p-6">
          {/* Top row: Title + close */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-lg font-bold text-slate-900">
                  {bug.title}
                </h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${sev.badge}`}
                >
                  {sev.label}
                </span>
              </div>
              <span
                className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${statusStyle}`}
              >
                {bug.status?.replace("_", " ")}
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 transition p-1 rounded-lg hover:bg-slate-100 shrink-0"
            >
              <svg
                width="18"
                height="18"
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
            </button>
          </div>

          {/* Description */}
          {bug.description && (
            <div className="mb-5">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                Description
              </p>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                {bug.description}
              </p>
            </div>
          )}

          {/* Attachments */}
          <div className="mb-5">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              Attachments
            </p>
            {Array.isArray(bug.attachments) && bug.attachments.length > 0 ? (
              <div className="space-y-2">
                {bug.attachments.map((att, idx) => {
                  const hasData =
                    typeof att?.contentBase64 === "string" &&
                    att.contentBase64.startsWith("data:");
                  const href = hasData ? att.contentBase64 : att?.url;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {att?.fileName || `Attachment ${idx + 1}`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {att?.fileSize
                            ? `${Math.round(att.fileSize / 1024)} KB`
                            : ""}
                        </p>
                      </div>
                      {href ? (
                        <a
                          href={href}
                          download={att?.fileName || undefined}
                          className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 border border-slate-200 bg-white px-3 py-2 rounded-lg hover:bg-slate-50 transition"
                        >
                          Download
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          No file data
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                No attachments
              </div>
            )}
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Reporter
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                  {bug.reportedBy?.name?.charAt(0)?.toUpperCase() || "?"}
                </div>
                <span className="text-xs font-semibold text-slate-800">
                  {bug.reportedBy?.name || "Unknown"}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Task
              </p>
              <span className="text-xs font-semibold text-slate-800 truncate block">
                {bug.taskId?.title || "N/A"}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Project
              </p>
              <span className="text-xs font-semibold text-slate-800 truncate block">
  {typeof bug.taskId?.projectId === "object"
    ? bug.taskId?.projectId?.name || "N/A"
    : bug.taskId?.project?.name || "N/A"}
</span>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                Reported On
              </p>
              <span className="text-xs font-semibold text-slate-800">
                {bug.createdAt
                  ? new Date(bug.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "N/A"}
              </span>
            </div>
          </div>

          {/* Edit form (QA/Admin) */}
          {canEdit && (
            <div className="mb-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  Edit Bug Report
                </p>
                <div className="flex items-center gap-2">
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1.5 bg-slate-900 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      <Icons.Edit />
                      Edit
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsEditing(false);
                          setDraft({
                            title: bug.title || "",
                            description: bug.description || "",
                            severity: bug.severity || "MEDIUM",
                            status: bug.status || "OPEN",
                          });
                        }}
                        className="bg-white border border-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-slate-50 transition"
                        disabled={saving}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSave}
                        className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-700 transition disabled:opacity-50"
                        disabled={saving}
                      >
                        {saving ? "Saving..." : "Save"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="space-y-3">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Title
                    </p>
                    <input
                      value={draft.title}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, title: e.target.value }))
                      }
                      className={inputCls}
                      placeholder="Bug title"
                      maxLength={200}
                      disabled={saving}
                    />
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Description
                    </p>
                    <textarea
                      value={draft.description}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      className={inputCls}
                      placeholder="Bug description"
                      rows={4}
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                        Severity
                      </p>
                      <select
                        value={draft.severity}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            severity: e.target.value,
                          }))
                        }
                        className={inputCls}
                        disabled={saving}
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                      </select>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                        Status
                      </p>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            status: e.target.value,
                          }))
                        }
                        className={inputCls}
                        disabled={saving}
                      >
                        <option value="OPEN">Open</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="WONT_FIX">Won't Fix</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bug ID footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <span className="text-[10px] text-slate-400 font-mono">
              ID: {bug._id}
            </span>
            <div className="flex items-center gap-2">
              {canDelete && (
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition"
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
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Delete
                </button>
              )}
              <button
                onClick={onClose}
                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
