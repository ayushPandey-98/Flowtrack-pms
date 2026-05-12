import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  API,
  getRejectedUsers,
  getEditedUsers,
  reApproveUser,
  updateUser,
  deleteUser,
} from "../services/api";
import { toast } from "sonner";

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icon = {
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
  Users: () => (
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
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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
  Clock: () => (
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
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
};

// ── Role colors ───────────────────────────────────────────────────────────────
function roleColor(role) {
  return (
    {
      ADMIN: "bg-red-100 text-red-700",
      PM: "bg-violet-100 text-violet-700",

      DEVELOPER: "bg-blue-100 text-blue-700",
      QA: "bg-purple-100 text-purple-700",
      BUSINESS_USER: "bg-teal-100 text-teal-700",
    }[role] || "bg-slate-100 text-slate-600"
  );
}

// ── Input style ───────────────────────────────────────────────────────────────
const inputCls =
  "w-full border border-slate-200 bg-slate-50 px-3 py-2.5 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent focus:bg-white placeholder-slate-400 transition-all hover:border-slate-300 hover:bg-white";

// ── Field ─────────────────────────────────────────────────────────────────────
function Field({ label, children }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ name, size = "sm" }) {
  const sz = size === "lg" ? "w-12 h-12 text-base" : "w-7 h-7 text-[11px]";
  return (
    <div
      className={`${sz} rounded-full bg-slate-900 flex items-center justify-center text-white font-bold shrink-0`}
    >
      {name?.charAt(0)?.toUpperCase() || "?"}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function EmployeesPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingUsers, setPendingUsers] = useState([]);
  const [approvedUsers, setApprovedUsers] = useState([]);
  const [rejectedUsers, setRejectedUsers] = useState([]);
  const [editedUsers, setEditedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", role: "" });
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState({});

  const fetchPendingUsers = async () => {
    try {
      const res = await API.get("/auth/pending-users");
      setPendingUsers(res.data.data || []);
    } catch {
      toast.error("Failed to fetch pending users");
    }
  };

  const fetchApprovedUsers = async () => {
    try {
      const res = await API.get("/users");
      const approved = (res.data || [])
        .filter((u) => u.approvalStatus === "Approved")
        .map((u) => ({
          id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          signupDate: new Date(u.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        }));
      setApprovedUsers(approved);
    } catch {
      toast.error("Failed to fetch approved users");
    }
  };

  const fetchRejectedUsers = async () => {
    try {
      const res = await getRejectedUsers();
      setRejectedUsers(res.data.data || []);
    } catch {
      toast.error("Failed to fetch rejected users");
    }
  };

  const fetchEditedUsers = async () => {
    try {
      const res = await getEditedUsers();
      setEditedUsers(res.data.data || []);
    } catch {
      toast.error("Failed to fetch edited users");
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchPendingUsers(),
      fetchApprovedUsers(),
      fetchRejectedUsers(),
      fetchEditedUsers(),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleApprove = async (id, name = "User") => {
    toast.custom(
      (t) => (
        <div className="w-[380px] rounded-2xl bg-white shadow-2xl border border-slate-200 p-5 animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-emerald-100 flex items-center justify-center text-xl">
              ✅
            </div>

            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-900">
                Approve User Access
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {name} will be able to log in and access the platform after
                approval.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 mt-5">
            <button
              onClick={() => toast.dismiss(t)}
              className="px-4 h-10 rounded-xl border border-slate-300 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>

            <button
              onClick={async () => {
                toast.dismiss(t);

                setActionLoading((p) => ({ ...p, [id]: "approve" }));

                const loadingToast = toast.loading("Approving user...", {
                  description: "Updating permissions and refreshing list.",
                });

                try {
                  await API.put(`/auth/${id}/approve`);

                  toast.dismiss(loadingToast);

                  toast.success("User Approved 🎉", {
                    description: `${name} can now log in successfully.`,
                    duration: 4000,
                    style: {
                      border: "1px solid #22c55e",
                      background: "#f0fdf4",
                      color: "#166534",
                    },
                  });

                  await fetchPendingUsers();
                } catch (error) {
                  toast.dismiss(loadingToast);

                  toast.error("Approval Failed ❌", {
                    description: "Something went wrong. Please try again.",
                    duration: 4000,
                    style: {
                      border: "1px solid #ef4444",
                      background: "#fef2f2",
                      color: "#991b1b",
                    },
                  });
                } finally {
                  setActionLoading((p) => ({ ...p, [id]: null }));
                }
              }}
              className="px-4 h-10 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition shadow-md"
            >
              Approve Now
            </button>
          </div>
        </div>
      ),
      {
        duration: Infinity,
        position: "top-center",
      },
    );
  };

  const handleReject = async (id, name = "User") => {
    toast.custom(
      (t) => (
        <div className="w-[390px] rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-red-100 flex items-center justify-center text-xl">
              ❌
            </div>

            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-900">
                Reject Account Request
              </h3>

              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {name}'s account request will be rejected and access will remain
                blocked.
              </p>
            </div>
          </div>

          {/* Warning */}
          <div className="mt-4 rounded-xl bg-red-50 border border-red-100 px-3 py-2">
            <p className="text-[12px] text-red-700 font-medium">
              This action can be changed later by admin if needed.
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 mt-5">
            <button
              onClick={() => toast.dismiss(t)}
              className="px-4 h-10 rounded-xl border border-slate-300 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>

            <button
              onClick={async () => {
                toast.dismiss(t);

                setActionLoading((p) => ({ ...p, [id]: "reject" }));

                const loadingToast = toast.loading("Rejecting request...", {
                  description: "Updating account status.",
                });

                try {
                  await API.put(`/auth/${id}/reject`);

                  toast.dismiss(loadingToast);

                  toast.success("User Rejected 🚫", {
                    description: `${name}'s request has been rejected successfully.`,
                    duration: 4000,
                    style: {
                      border: "1px solid #ef4444",
                      background: "#fef2f2",
                      color: "#991b1b",
                    },
                  });

                  await fetchPendingUsers();
                } catch (error) {
                  toast.dismiss(loadingToast);

                  toast.error("Reject Failed ❌", {
                    description: "Something went wrong. Please try again.",
                    duration: 4000,
                    style: {
                      border: "1px solid #f97316",
                      background: "#fff7ed",
                      color: "#9a3412",
                    },
                  });
                } finally {
                  setActionLoading((p) => ({ ...p, [id]: null }));
                }
              }}
              className="px-4 h-10 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition shadow-md"
            >
              Reject Now
            </button>
          </div>
        </div>
      ),
      {
        duration: Infinity,
        position: "top-center",
      },
    );
  };

  const getCurrentUsers = () => {
    switch (activeTab) {
      case "pending":
        return pendingUsers;
      case "approved":
        return approvedUsers;
      case "rejected":
        return rejectedUsers;
      case "edited":
        return editedUsers;
      default:
        return [];
    }
  };

  const currentUsers = getCurrentUsers();

  const handleView = (id) => {
    const u = currentUsers.find((u) => u.id === id || u._id === id);
    if (!u) return;
    setSelectedUser(u);
    setShowViewModal(true);
  };

  const handleEdit = (id) => {
    const u = currentUsers.find((u) => u.id === id || u._id === id);
    if (!u) return;
    setSelectedUser(u);
    setEditForm({ name: u.name, email: u.email, role: u.role });
    setShowEditModal(true);
  };

  const handleReApprove = async (id) => {
    if (!confirm("Re-approve this rejected user?")) return;
    setActionLoading((p) => ({ ...p, [id]: "reapprove" }));
    try {
      await reApproveUser(id);
      toast.success("User re-approved");
      await Promise.all([fetchRejectedUsers(), fetchApprovedUsers()]);
    } catch {
      toast.error("Failed to re-approve user");
    } finally {
      setActionLoading((p) => ({ ...p, [id]: null }));
    }
  };

  const handleDelete = async (id) => {
    toast.custom((t) => (
      <div className="w-[380px] rounded-2xl border border-slate-200 bg-white shadow-xl p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <Icon.Alert />
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-bold text-slate-800">Delete User</h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Are you sure you want to permanently delete this user?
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

              setActionLoading((p) => ({
                ...p,
                [id]: "delete",
              }));

              try {
                await deleteUser(id);

                toast.success("User deleted");

                await fetchAll();
              } catch {
                toast.error("Failed to delete user");
              } finally {
                setActionLoading((p) => ({
                  ...p,
                  [id]: null,
                }));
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

  const updateCurrentTabUser = (updatedUser) => {
    switch (activeTab) {
      case "pending":
        setPendingUsers((prev) =>
          prev.map((u) =>
            u.id === updatedUser.id ? { ...u, ...updatedUser } : u,
          ),
        );
        break;
      case "approved":
        setApprovedUsers((prev) =>
          prev.map((u) =>
            u.id === updatedUser.id ? { ...u, ...updatedUser } : u,
          ),
        );
        break;
      case "rejected":
        setRejectedUsers((prev) =>
          prev.map((u) =>
            u.id === updatedUser.id ? { ...u, ...updatedUser } : u,
          ),
        );
        break;
      case "edited":
        setEditedUsers((prev) =>
          prev.map((u) =>
            u.id === updatedUser.id ? { ...u, ...updatedUser } : u,
          ),
        );
        break;
    }
  };

  const handleGenericUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Optimistic update
      const optimisticUser = { ...selectedUser, ...editForm };
      updateCurrentTabUser(optimisticUser);

      await updateUser(selectedUser.id, editForm);

      toast.success(`User "${editForm.name}" updated successfully! 🎉`);
      setShowEditModal(false);
      await fetchAll(); // Sync with server
    } catch (error) {
      toast.error(
        `Update failed: ${error.response?.data?.message || error.message || "Unknown error"}`,
      );
      // Revert optimistic update on error
      await fetchAll();
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = handleGenericUpdate;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="max-w-5xl space-y-4"
    >
      {/* Summary + Tab switcher */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            User Management
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {pendingUsers.length} pending · {approvedUsers.length} approved ·{" "}
            {rejectedUsers.length} rejected · {editedUsers.length} edited
          </p>
        </div>
        <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
          {[
            {
              id: "pending",
              label: "Pending",
              count: pendingUsers.length,
              active: "bg-amber-500 text-white shadow-sm",
            },
            {
              id: "approved",
              label: "Approved",
              count: approvedUsers.length,
              active: "bg-emerald-600 text-white shadow-sm",
            },
            {
              id: "rejected",
              label: "Rejected",
              count: rejectedUsers.length,
              active: "bg-red-500 text-white shadow-sm",
            },
            {
              id: "edited",
              label: "Edited",
              count: editedUsers.length,
              active: "bg-orange-500 text-white shadow-sm",
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? tab.active
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.id
                    ? "bg-white/25"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {currentUsers.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
              {activeTab === "pending" ? (
                <Icon.Clock />
              ) : activeTab === "rejected" ? (
                <Icon.X />
              ) : activeTab === "edited" ? (
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              ) : (
                <Icon.Users />
              )}
            </div>
            <p className="text-sm font-semibold text-slate-600">
              {activeTab === "pending"
                ? "No pending requests"
                : activeTab === "rejected"
                  ? "No rejected users"
                  : activeTab === "edited"
                    ? "No edited users"
                    : "No approved users yet"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {activeTab === "pending"
                ? "All signup requests have been processed"
                : activeTab === "rejected"
                  ? "Rejected accounts can be re-approved"
                  : activeTab === "edited"
                    ? "Admins have modified these users"
                    : "Approve users from the Pending tab"}
            </p>
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {activeTab === "rejected"
                  ? [
                      "User",
                      "Email",
                      "Role",
                      "Rejected Date",
                      "Rejected By",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wide"
                      >
                        {h}
                      </th>
                    ))
                  : activeTab === "edited"
                    ? [
                        "User",
                        "Email",
                        "Role",
                        "Last Edited By",
                        "Last Edited Date",
                        "Actions",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wide"
                        >
                          {h}
                        </th>
                      ))
                    : [
                        "User",
                        "Email",
                        "Role",
                        "Signup Date",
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
              {currentUsers.map((u) => {
                const isPending = activeTab === "pending";
                const isRejected = activeTab === "rejected";
                const isEdited = activeTab === "edited";
                const isActing = actionLoading[u.id || u._id];

                return (
                  <tr
                    key={u.id || u._id}
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    {/* User */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} />
                        <span className="font-semibold text-slate-800">
                          {u.name}
                        </span>
                      </div>
                    </td>
                    {/* Email */}
                    <td className="px-4 py-3 text-slate-500 font-medium">
                      {u.email}
                    </td>
                    {/* Role */}
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${roleColor(u.role)}`}
                      >
                        {u.role}
                      </span>
                    </td>
                    {/* Variable Column 4 */}
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {isRejected
                        ? u.rejectedDate || "Unknown"
                        : isEdited
                          ? u.editedByName || "Admin"
                          : u.signupDate || "—"}
                    </td>
                    {/* Variable Column 5 */}
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {isRejected ? (
                        u.rejectedByName || "Admin"
                      ) : isEdited ? (
                        u.editedDate || "Unknown"
                      ) : (
                        <span className="inline-flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              isPending
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isPending ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                            />
                            {isPending ? "Pending" : "Approved"}
                          </span>

                          {u?.provider === "microsoft" && (
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-[10px] font-bold border border-blue-200">
                              MICROSOFT
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-5">
                      <div className="flex items-center gap-1">
                        {/* View */}
                        <button
                          onClick={() => handleView(u.id || u._id)}
                          title="View Details"
                          className="p-1.5   text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all group-hover:scale-[1.05]"
                        >
                          <Icon.Eye />
                        </button>
                        {/* Edit */}
                        <button
                          onClick={() => handleEdit(u.id || u._id)}
                          title="Edit User"
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all group-hover:scale-[1.05]"
                        >
                          <Icon.Edit />
                        </button>

                        {/* Tab-specific actions */}
                        {isPending && (
                          <>
                            <button
                              onClick={() => handleApprove(u.id || u._id)}
                              disabled={!!isActing}
                              title="Approve"
                              className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50 group-hover:scale-[1.05]"
                            >
                              {isActing === "approve" ? (
                                <div className="w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Icon.Check />
                              )}
                            </button>
                            <button
                              onClick={() => handleReject(u.id || u._id)}
                              disabled={!!isActing}
                              title="Reject"
                              className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50 group-hover:scale-[1.05]"
                            >
                              {isActing === "reject" ? (
                                <div className="w-3 h-3 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Icon.X />
                              )}
                            </button>
                          </>
                        )}

                        {isRejected && (
                          <>
                            <button
                              onClick={() => handleReApprove(u.id || u._id)}
                              disabled={!!isActing}
                              title="Approve Again"
                              className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50 group-hover:scale-[1.05]"
                            >
                              {isActing === "reapprove" ? (
                                <div className="w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Icon.Check />
                              )}
                            </button>
                            <button
                              onClick={() => handleDelete(u.id || u._id)}
                              disabled={!!isActing}
                              title="Delete"
                              className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50 group-hover:scale-[1.05]"
                            >
                              {isActing === "delete" ? (
                                <div className="w-3 h-3 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                "🗑️"
                              )}
                            </button>
                          </>
                        )}

                        {/* {isEdited && (
                          <>
                            <button
                              onClick={() => handleEdit(u.id || u._id)}
                              title="Edit Again"
                              className="p-1.5 text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-lg transition-all group-hover:scale-[1.05]"
                            >
                              <Icon.Edit />
                            </button>
                            <span
                              className="p-1.5 text-orange-500"
                              title="Recently Edited"
                            >
                              ✏️
                            </span>
                          </>
                        )} */}

                        {!isPending && !isRejected && !isEdited && (
                          <span
                            className="p-1.5 text-emerald-500"
                            title="Active"
                          >
                            <Icon.Check />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── View Modal ───────────────────────────────────────────────────── */}
      {showViewModal && selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background: "rgba(15,23,42,0.55)",
            backdropFilter: "blur(4px)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowViewModal(false);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-800">User Profile</p>
              <button
                onClick={() => setShowViewModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200 transition"
              >
                <Icon.X />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
                <Avatar name={selectedUser.name} size="lg" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedUser.name}
                  </p>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded ${roleColor(selectedUser.role)}`}
                  >
                    {selectedUser.role}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { label: "Email", value: selectedUser.email },
                  { label: "Signup Date", value: selectedUser.signupDate },
                  {
                    label: "Status",
                    value:
                      activeTab === "pending" ? "Pending Approval" : "Approved",
                  },
                ].map((row, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0"
                  >
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {row.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowViewModal(false)}
                className="w-full mt-5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ───────────────────────────────────────────────────── */}
      {showEditModal && selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background: "rgba(15,23,42,0.55)",
            backdropFilter: "blur(4px)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEditModal(false);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar name={selectedUser.name} />
                <p className="text-sm font-bold text-slate-800">Edit User</p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200 transition"
              >
                <Icon.X />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="p-5 space-y-3.5">
              <Field label="Full Name">
                <input
                  className={inputCls}
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  className={inputCls}
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Role">
                <div className="relative">
                  <select
                    className={`${inputCls} appearance-none pr-9`}
                    value={editForm.role}
                    onChange={(e) =>
                      setEditForm({ ...editForm, role: e.target.value })
                    }
                  >
                    <option value="PM">Project Manager</option>
                    <option value="DEVELOPER">Developer</option>
                    <option value="QA">QA Engineer</option>
                    <option value="BUSINESS_USER">Business Client</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <Icon.ChevronDown />
                  </div>
                </div>
              </Field>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs hover:bg-slate-800 disabled:opacity-60 transition"
                >
                  {saving ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Icon.Save />
                  )}
                  {saving ? "Saving…" : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
