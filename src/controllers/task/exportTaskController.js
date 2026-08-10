// Extracted export logic moved here to separate controller responsibilities.

import Task from "../../models/taskModel.js";
import Project from "../../models/projectModel.js";
import mongoose from "mongoose";

const TASK_STATUSES = new Set([
  "TODO",
  "IN_PROGRESS",
  "ON_HOLD",
  "QA_TESTING",
  "DONE",
]);
const getStatusCondition = (value) => {
  const statuses = String(value || "")
    .split(",")
    .map((status) => status.trim().toUpperCase())
    .filter((status) => TASK_STATUSES.has(status));
  if (statuses.length === 0) return null;
  return statuses.length === 1 ? statuses[0] : { $in: statuses };
};

// Keep the logic identical to the one in taskController.js
// (no behavior changes).

const matchesSearchQuery = (task, query) => {
  const q = query.trim();
  if (!q) return true;
  const regex = new RegExp(q, "i");

  if (regex.test(task.title || "")) return true;
  if (regex.test(task.description || "")) return true;
  if (regex.test(task.projectId?.name || "")) return true;
  if (regex.test(task.createdBy?.name || "")) return true;
  if (regex.test(task.createdBy?.email || "")) return true;
  return task.assignees?.some(
    (a) => regex.test(a.name || "") || regex.test(a.email || ""),
  );
};

const buildAccessibleTaskFilter = async (req) => {
  const { status, priority, projectId } = req.query;
  const filter = {};

  const statusCondition = getStatusCondition(status);
  if (statusCondition) {
    filter.status = statusCondition;
  }

  if (priority && priority !== "ALL") {
    filter.priority = priority;
  }

  if (req.user.role === "ADMIN") {
    if (projectId) {
      filter.projectId = projectId;
    }
    return filter;
  }

  const userProjects = await Project.find({
    $or: [
      { createdBy: req.user.id },
      { projectLead: req.user.id },
      { teamMembers: req.user.id },
    ],
  }).select("_id");

  const userProjectIds = userProjects.map((p) => p._id);

  if (req.user.role === "PM") {
    if (projectId) {
      if (
        !userProjectIds.some((id) => id.toString() === projectId.toString())
      ) {
        throw new Error(
          "Access denied: You are not assigned to the requested project.",
        );
      }
      filter.projectId = projectId;
      return filter;
    }

    filter.projectId = { $in: userProjectIds };
    return filter;
  }

  if (projectId) {
    if (!userProjectIds.some((id) => id.toString() === projectId.toString())) {
      throw new Error(
        "Access denied: You are not assigned to the requested project.",
      );
    }
    filter.projectId = projectId;
    return filter;
  }

  return {
    ...filter,
    $or: [{ assignees: req.user.id }, { projectId: { $in: userProjectIds } }],
  };
};

export const exportTasksExcel = async (req, res) => {
  try {
    const { q, status, priority, projectId } = req.query;

    // RBAC filter (same rules as UI list)
    const filter = await buildAccessibleTaskFilter(req);

    const statusCondition = getStatusCondition(status);
    if (statusCondition) filter.status = statusCondition;
    if (priority && priority !== "ALL") filter.priority = priority;
    if (projectId) filter.projectId = projectId;

    let tasks = await Task.find(filter)
      .populate("assignees", "name email role")
      .populate("projectId", "name")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    if (q?.trim()) {
      tasks = tasks.filter((task) => matchesSearchQuery(task, q));
    }

    const rows = tasks.map((task) => {
      const assigneeNames = (task.assignees || [])
        .map((a) => a.name)
        .filter(Boolean);
      const projectName = task.projectId?.name || "";
      const created = task.createdAt
        ? new Date(task.createdAt).toLocaleDateString("en-US")
        : "";
      const due = task.dueDate
        ? new Date(task.dueDate).toLocaleDateString("en-US")
        : "";

      return {
        Task: task.title || "",
        Project: projectName,
        Assignee: assigneeNames.length
          ? assigneeNames.join(", ")
          : "Unassigned",
        Priority: task.priority || "",
        Created: created,
        Due: due,
        Status:
          task.status === "IN_PROGRESS"
            ? "In Progress"
            : task.status === "ON_HOLD"
              ? "On Hold"
              : task.status === "QA_TESTING"
                ? "QA Testing"
                : task.status === "DONE"
                  ? "Done"
                  : "Todo",
      };
    });

    const xlsx = await loadXlsx();
    if (!xlsx) {
      return res.status(500).json({
        success: false,
        message:
          "Excel export failed: missing dependency 'xlsx' on server. Redeploy after installing backend dependencies.",
      });
    }

    const worksheet = xlsx.utils.json_to_sheet(rows);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, "Tasks");

    const file = xlsx.write(workbook, { bookType: "xlsx", type: "buffer" });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tasks_export_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );

    res.status(200).send(file);
  } catch (error) {
    console.error("TASK EXPORT ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

const loadXlsx = async () => {
  try {
    const mod = await import("xlsx");
    return mod?.default || mod;
  } catch (error) {
    console.error(
      "XLSX dependency is not installed on the server:",
      error.message,
    );
    return null;
  }
};
