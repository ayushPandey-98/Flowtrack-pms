import { useState, useEffect } from "react";
import { API } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  X: () => (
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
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
};

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10";

export default function CreateTaskModal({
  isOpen,
  onClose,
  onTaskCreated,
  userProjects,
  editingTask = null,
}) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    projectId: "",
    priority: "Medium",
    dueDate: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [dueDateError, setDueDateError] = useState("");

  const isEditMode = !!editingTask;

  // Initialize form data when editingTask changes
  useEffect(() => {
    if (editingTask) {
      setFormData({
        title: editingTask.title || "",
        description: editingTask.description || "",
        projectId: editingTask.projectId || "",
        priority: editingTask.priority || "Medium",
        dueDate: editingTask.dueDate ? editingTask.dueDate.split("T")[0] : "",
      });
    } else {
      setFormData({
        title: "",
        description: "",
        projectId: "",
        priority: "Medium",
        dueDate: "",
      });
    }
  }, [editingTask, isOpen]);

  const selectedProject = userProjects.find(
    (p) => p._id === formData.projectId,
  );

  useEffect(() => {
    if (formData.dueDate && selectedProject?.startDate) {
      const due = new Date(formData.dueDate);
      const start = new Date(selectedProject.startDate);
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
  }, [formData.dueDate, selectedProject]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (dueDateError) return;

    try {
      setSubmitting(true);
      let response;

      if (isEditMode) {
        // Update existing task
        response = await API.put(`/tasks/${editingTask._id}`, formData);
        toast.success("Task updated successfully!");
      } else {
        // Create new task
        response = await API.post("/tasks", {
          ...formData,
          assignees: [user._id], // Assign to self
          status: "TODO",
        });
        toast.success("Task created successfully!");
      }

      onTaskCreated(response.data.data || response.data);
      onClose();
      setFormData({
        title: "",
        description: "",
        projectId: "",
        priority: "Medium",
        dueDate: "",
      });
    } catch (err) {
      console.error("Task operation error:", err);
      toast.error(
        err.response?.data?.message ||
          (isEditMode ? "Failed to update task" : "Failed to create task"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              {isEditMode ? "Edit Task" : "Create New Task"}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {isEditMode
                ? "Update task details"
                : "Create a task for yourself in one of your assigned projects"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <Icon.X />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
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
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </Field>

            {/* Project */}
            <Field label="Project" required>
              <select
                className={inputCls}
                value={formData.projectId}
                onChange={(e) =>
                  setFormData({ ...formData, projectId: e.target.value })
                }
                required
              >
                <option value="">Select Project</option>
                {userProjects.map((p) => (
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
                  setFormData({ ...formData, priority: e.target.value })
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </Field>

            {/* Due Date */}
            <div className="md:col-span-2">
              <Field label="Due Date" required>
                <input
                  type="date"
                  className={inputCls}
                  value={formData.dueDate}
                  onChange={(e) =>
                    setFormData({ ...formData, dueDate: e.target.value })
                  }
                  min={
                    selectedProject?.startDate
                      ? selectedProject.startDate.split("T")[0]
                      : undefined
                  }
                  required
                />
                {dueDateError && (
                  <p className="mt-1 text-xs text-red-500">{dueDateError}</p>
                )}
              </Field>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || dueDateError}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Icon.Plus />
              )}
              {submitting
                ? isEditMode
                  ? "Updating..."
                  : "Creating..."
                : isEditMode
                  ? "Update Task"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export { CreateTaskModal };
