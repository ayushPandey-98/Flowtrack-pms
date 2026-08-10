import Task from "../models/taskModel.js";
import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Notification from "../models/notificationModel.js";
import mongoose from "mongoose";

const TASK_STATUSES = new Set([
  "TODO",
  "IN_PROGRESS",
  "ON_HOLD",
  "QA_TESTING",
  "DONE",
]);
const toLocalCalendarDay = (value) => {
  if (!value) return null;
  const dateOnlyMatch =
    typeof value === "string" ? value.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  const date = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3]),
      )
    : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};
const getStatusCondition = (value) => {
  const statuses = String(value || "")
    .split(",")
    .map((status) => status.trim().toUpperCase())
    .filter((status) => TASK_STATUSES.has(status));
  if (statuses.length === 0) return null;
  return statuses.length === 1 ? statuses[0] : { $in: statuses };
};

export {
  searchTasksGlobal,
  getTaskSummary,
} from "./task/taskSearchController.js";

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
  })
    .select("_id")
    .lean();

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

const parsePaginationParams = (req) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  let limit;

  // If no limit provided → return all data
  if (!req.query.limit) {
    limit = null;
  } else {
    limit = Math.max(parseInt(req.query.limit, 10) || 20, 1);
  }

  const skip = limit ? (page - 1) * limit : 0;

  return { page, limit, skip };
};
const filterTasksBySearch = (tasks, q) => {
  if (!q?.trim()) return tasks;
  return tasks.filter((task) => matchesSearchQuery(task, q));
};

const getCreatedAtRangeMatch = (filterCreated) => {
  if (!filterCreated || filterCreated === "ALL") return null;

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const toISODateStart = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  };

  const from = (() => {
    switch (filterCreated) {
      case "TODAY":
        return toISODateStart(now);
      case "LAST_7_DAYS": {
        const x = new Date(now);
        x.setDate(x.getDate() - 6);
        return toISODateStart(x);
      }
      case "LAST_30_DAYS": {
        const x = new Date(now);
        x.setDate(x.getDate() - 29);
        return toISODateStart(x);
      }
      case "THIS_MONTH":
        return new Date(now.getFullYear(), now.getMonth(), 1);
      default:
        return null;
    }
  })();

  if (!from) return null;

  const to = (() => {
    switch (filterCreated) {
      case "TODAY":
      case "LAST_7_DAYS":
      case "LAST_30_DAYS":
        return now;
      case "THIS_MONTH":
        return new Date(now.getFullYear(), now.getMonth() + 1, 0);
      default:
        return now;
    }
  })();

  return { $gte: from, $lte: to };
};

const buildOverdueMatch = (overdue) => {
  if (overdue !== "true" && overdue !== true) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    $and: [
      { dueDate: { $ne: null } },
      { status: { $ne: "DONE" } },
      { dueDate: { $lt: today } },
    ],
  };
};

const paginateTasks = (tasks, page, limit) => {
  const total = tasks.length;
  const pages = Math.max(Math.ceil(total / limit), 1);
  const start = (page - 1) * limit;
  return {
    tasks: tasks.slice(start, start + limit),
    pagination: { page, limit, pages, total },
  };
};
// ================= CREATE TASK =================
const emitTaskRealtime = (payload) => {
  try {
    global.io?.emit("task:changed", payload);
  } catch {
    // no-op
  }
};

export const createTask = async (req, res) => {
  try {
    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PM" &&
      req.user.role !== "DEVELOPER" &&
      req.user.role !== "QA"
    ) {
      return res.status(403).json({
        message:
          "Access denied: Only Admin, PM, Developer and QA can create tasks",
      });
    }

    const {
      title,
      description,
      projectId,
      assignees,
      priority,
      startDate,
      dueDate,
      status,
    } = req.body;

    if (!title || !projectId || !assignees?.length || !dueDate) {
      return res.status(400).json({
        message:
          "Title, projectId, assignees (array), and dueDate are required",
      });
    }

    const taskDueDay = toLocalCalendarDay(dueDate);
    const today = toLocalCalendarDay(new Date());
    if (!taskDueDay) {
      return res.status(400).json({ message: "Due date is invalid" });
    }
    if (taskDueDay < today) {
      return res.status(400).json({
        message: "Due date must be today or a future date",
      });
    }

    const users = await User.find({
      _id: { $in: assignees },
    });

    if (users.length !== assignees.length) {
      return res.status(400).json({
        message: "One or more assignees not found",
      });
    }

    const invalid = users.filter((u) => {
      const isAdminPmAssignee = u.role === "ADMIN" || u.role === "PM";
      if (!isAdminPmAssignee) return false;

      // ADMIN can assign to anyone (including other ADMIN/PM)
      if (req.user.role === "ADMIN") return false;

      // PM can assign only to themselves
      if (req.user.role === "PM") return !u._id.equals(req.user.id);

      // Everyone else: deny assigning to ADMIN/PM
      return true;
    });

    if (invalid.length > 0) {
      return res.status(400).json({
        message:
          "Invalid assignees: only ADMIN can assign tasks to other ADMIN/PM users. PM can only assign tasks to themselves.",
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const isProjectCreator =
      project.createdBy?.toString() === req.user.id.toString();
    const isProjectLead =
      project.projectLead?.toString() === req.user.id.toString();
    const isProjectTeamMember = project.teamMembers.some(
      (member) => member.toString() === req.user.id.toString(),
    );

    // PM/DEVELOPER/QA can only create tasks in projects they are assigned to.
    if (["PM", "DEVELOPER", "QA"].includes(req.user.role)) {
      if (!isProjectCreator && !isProjectLead && !isProjectTeamMember) {
        return res.status(403).json({
          message:
            "Access denied: You can only create tasks in projects you are assigned to",
        });
      }
    }

    // if (
    //   status === "DONE" &&
    //   req.user.role === "PM" &&
    //   !isProjectLead
    // ) {
    //   return res.status(403).json({
    //     message: "Only this project's PM can create the task as Done",
    //   });
    // }

    if (startDate && project.startDate) {
      const taskStart = new Date(startDate);
      const projStart = new Date(project.startDate);
      if (taskStart < projStart) {
        return res.status(400).json({
          message: `Task start date cannot be before project start date (${projStart.toLocaleDateString()})`,
        });
      }
    }

    if (dueDate && startDate) {
      const taskDue = new Date(dueDate);
      const taskStart = new Date(startDate);
      if (taskDue < taskStart) {
        return res.status(400).json({
          message: "Due date must be on or after task start date",
        });
      }
    }

    const task = await Task.create({
      title,
      description: description || "",
      projectId,
      assignees,
      createdBy: req.user.id,
      priority: priority || "Medium",
      startDate: startDate ? new Date(startDate) : null,
      dueDate: new Date(dueDate),
      status: status || "TODO",
      assignedAt: new Date(),
      closedBy: status === "DONE" ? req.user.id : null,
      closedAt: status === "DONE" ? new Date() : null,
    });

    await task.populate([
      { path: "assignees", select: "name email role" },
      { path: "projectId", select: "name projectLead createdBy teamMembers" },
      { path: "createdBy", select: "name email role" },
      { path: "closedBy", select: "name email role" },
    ]);

    // 🔔 NOTIFICATION: Notify assignees + PM about new task
    const { default: createNotification } =
      await import("../utils/createNotification.js");
    const { getNotificationTargets } =
      await import("../utils/notificationTargets.js");
    const targetUserIds = await getNotificationTargets(
      task.projectId._id,
      task._id,
      "taskCreated",
    );
    await createNotification({
      title: `New Task Created: ${task.title}`,
      message: `${req.user.name} created "${task.title}" in "${task.projectId.name}"`,
      type: "taskCreated",
      activityType: "create",
      targetUserIds,
      taskId: task._id,
      projectId: task.projectId._id,
      performedBy: req.user.id,
      metadata: {
        priority: task.priority,
        dueDate: task.dueDate,
        status: task.status,
      },
    });

    emitTaskRealtime({
      action: "created",
      taskId: task._id,
      projectId: task.projectId?._id || task.projectId,
      occurredAt: Date.now(),
      performedBy: req.user.id,
    });

    res.status(201).json({
      message: "Task created successfully",
      data: task,
    });
  } catch (error) {
    console.error("TASK CREATE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
// ================= GET ALL TASKS =================
export const getTasks = async (req, res) => {
  try {
    const filter = await buildAccessibleTaskFilter(req);
    const { q } = req.query;
    const { page, limit, skip } = parsePaginationParams(req);
    let tasks = [];
    let pagination = { page, limit, pages: 1, total: 0 };

    if (q?.trim()) {
      const allTasks = await Task.find(filter)
        .populate("assignees", "name email role")
        .populate("projectId", "name projectLead createdBy teamMembers")
        .populate("createdBy", "name email role")
        .populate("closedBy", "name email role")
        .sort({ createdAt: -1 })
        .lean();

      const filteredTasks = filterTasksBySearch(allTasks, q);
      const paged = paginateTasks(filteredTasks, page, limit);
      tasks = paged.tasks;
      pagination = paged.pagination;
    } else {
      const dashboardView = req.query.view === "dashboard";
      let query = Task.find(filter);

      if (dashboardView) {
        query = query
          .select("title projectId status priority dueDate createdAt")
          .populate("projectId", "name");
      } else {
        query = query
          .populate("assignees", "name email role")
          .populate("projectId", "name projectLead createdBy teamMembers")
          .populate("createdBy", "name email role")
          .populate("closedBy", "name email role");
      }

      query = query.sort({ createdAt: -1 }).lean();

      if (limit) {
        query = query.skip(skip).limit(limit);
      }

      let total;
      if (dashboardView && !limit) {
        tasks = await query;
        total = tasks.length;
      } else {
        const [count, taskResults] = await Promise.all([
          Task.countDocuments(filter),
          query,
        ]);
        total = count;
        tasks = taskResults;
      }

      pagination = {
        page,
        limit,
        pages: limit ? Math.max(Math.ceil(total / limit), 1) : 1,
        total,
      };
    }

    res.json({
      success: true,
      data: tasks,
      pagination,
    });
  } catch (error) {
    console.error("TASK GET ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ================= GET TASK BY ID =================
export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id)
      .populate("assignees", "name email role")
      .populate("projectId", "name projectLead createdBy teamMembers")
      .populate("createdBy", "name email role")
      .populate("closedBy", "name email role")
      .populate("comments.user", "name role");

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const isAssignee = task.assignees.some(
      (a) => a._id.toString() === req.user.id,
    );

    const isCreator = task.createdBy?._id?.toString() === req.user.id;

    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PM" &&
      !isAssignee &&
      !isCreator
    ) {
      return res.status(403).json({
        message:
          "Access denied : This is not your task, and you are not an admin or PM",
      });
    }

    res.json({
      message: "Task fetched successfully",
      data: task,
    });
  } catch (error) {
    console.error("TASK GET BY ID ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
// ================= UPDATE TASK =================
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id).populate("assignees");

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const isAssignee = task.assignees.some(
      (a) => a._id?.toString() === req.user.id.toString(),
    );
    const isCreator = task.createdBy?.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "ADMIN";
    const isPM = req.user.role === "PM";

    if (!isAssignee && !isCreator && !isAdmin && !isPM) {
      return res.status(403).json({
        message: `Access denied. Assignee: ${isAssignee}, Creator: ${isCreator}, Role: ${req.user.role}`,
      });
    }

    const {
      title,
      description,
      projectId,
      assignees,
      priority,
      startDate,
      dueDate,
      status,
    } = req.body;

    // Validate assignees if being updated
    if (assignees) {
      const assigneeUsers = await User.find({
        _id: { $in: assignees },
      });

      if (assigneeUsers.length !== assignees.length) {
        return res.status(400).json({
          message: "One or more assignees not found",
        });
      }

      // Allow ADMIN/PM to assign tasks to themselves, but not to other ADMIN/PM users
      const invalid = assigneeUsers.filter((u) => {
        const isAdminPmAssignee = u.role === "ADMIN" || u.role === "PM";
        if (!isAdminPmAssignee) return false;

        // ADMIN can assign to anyone (including other ADMIN/PM)
        if (req.user.role === "ADMIN") return false;

        // PM can assign only to themselves
        if (req.user.role === "PM") return !u._id.equals(req.user.id);

        // Everyone else: deny assigning to ADMIN/PM
        return true;
      });

      if (invalid.length > 0) {
        return res.status(400).json({
          message:
            "Invalid assignees: only ADMIN can assign tasks to other ADMIN/PM users. PM can only assign tasks to themselves.",
        });
      }
    }

    const project = await Project.findById(projectId || task.projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const effectiveStartDate =
      startDate !== undefined ? startDate : task.startDate;
    const effectiveDueDate = dueDate !== undefined ? dueDate : task.dueDate;

    if (effectiveStartDate && project.startDate) {
      const taskStart = new Date(effectiveStartDate);
      const projStart = new Date(project.startDate);
      if (taskStart < projStart) {
        return res.status(400).json({
          message: `Task start date cannot be before project start date (${projStart.toLocaleDateString()})`,
        });
      }
    }

    if (effectiveDueDate && effectiveStartDate) {
      const taskDue = new Date(effectiveDueDate);
      const taskStart = new Date(effectiveStartDate);
      if (taskDue < taskStart) {
        return res.status(400).json({
          message: "Due date must be on or after task start date",
        });
      }
    }

    // Capture old values BEFORE applying updates
    const oldStatus = task.status;
    const oldDueDate = task.dueDate?.toISOString();
    const oldAssignees = [...task.assignees.map((a) => a.toString())];

    // 🔒 If task is already in QA_TESTING, block due-date edits for developers.
    // Status updates are still allowed.
    const isDueDateBeingUpdated = dueDate !== undefined;
    if (
      task.status === "QA_TESTING" &&
      req.user.role === "DEVELOPER" &&
      isDueDateBeingUpdated &&
      (!status || status === task.status)
    ) {
      return res.status(400).json({
        message:
          "Task is currently in QA Testing. Due date & Edits cannot be modified while the task is under QA review. You can still update the task status and save changes. For urgent updates, please contact the PM or Admin.",
      });
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (projectId) task.projectId = projectId;
    if (assignees) task.assignees = assignees;
    if (priority) task.priority = priority;
    if (startDate !== undefined)
      task.startDate = startDate ? new Date(startDate) : null;
    if (dueDate) task.dueDate = new Date(dueDate);
    if (status && status !== oldStatus) {
      if (status === "DONE") {
        const taskCreator = await User.findById(task.createdBy).select("role");
        const wasAssignedByAdminOrPm = ["ADMIN", "PM"].includes(
          taskCreator?.role,
        );

        if (wasAssignedByAdminOrPm) {
          const requesterId = req.user.id.toString();
          const isRelatedProjectPm =
            req.user.role === "PM" &&
            (project.projectLead?.toString() === requesterId ||
              project.createdBy?.toString() === requesterId ||
              project.teamMembers?.some(
                (memberId) => memberId.toString() === requesterId,
              ));

          if (!isAdmin && !isRelatedProjectPm) {
            return res.status(403).json({
              message:
                "Only an Admin or this project's PM can close an Admin/PM-assigned task",
            });
          }
        }

        task.closedBy = req.user.id;
        task.closedAt = new Date();
      } else if (oldStatus === "DONE") {
        task.closedBy = null;
        task.closedAt = null;
      }

      task.status = status;
    }

    await task.save();

    await task.populate([
      { path: "assignees", select: "name email role _id" },
      {
        path: "projectId",
        select: "name _id projectLead createdBy teamMembers",
      },
      { path: "createdBy", select: "name email role" },
      { path: "closedBy", select: "name email role" },
    ]);

    // 🔔 NOTIFICATIONS - AFTER SAVE & POPULATE (FIX 500 ERROR)
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");
      const projectIdStr = task.projectId._id.toString();
      const projectName = task.projectId.name;
      const updaterName = req.user.name || "Someone";

      // Status change
      if (req.body.status && req.body.status !== oldStatus) {
        const targetUserIds = await getNotificationTargets(
          projectIdStr,
          task._id.toString(),
          "taskStatusChanged",
        );
        await createNotification({
          title: `Task Status Updated: ${task.title}`,
          message: `${updaterName} changed status to "${req.body.status}" in "${projectName}"`,
          type: "taskStatusChanged",
          activityType: "status_change",
          targetUserIds,
          taskId: task._id,
          projectId: task.projectId._id,
          performedBy: req.user.id,
          metadata: { oldStatus, newStatus: req.body.status },
        });
      }

      // New assignees
      if (req.body.assignees) {
        const newAssignees = req.body.assignees.map((id) => id.toString());
        const addedAssignees = newAssignees.filter(
          (id) => !oldAssignees.includes(id),
        );

        for (const newAssigneeId of addedAssignees) {
          const assigneeTargets = await getNotificationTargets(
            projectIdStr,
            task._id.toString(),
            "taskAssigned",
          );
          await createNotification({
            title: `Task Assigned to You: ${task.title}`,
            message: `${updaterName} assigned you "${task.title}" in "${projectName}"`,
            type: "taskAssigned",
            activityType: "assign",
            targetUserIds: assigneeTargets,
            taskId: task._id,
            projectId: task.projectId._id,
            performedBy: req.user.id,
            metadata: { priority: task.priority, status: task.status },
          });
        }
      }

      // Deadline update
      if (req.body.dueDate && req.body.dueDate !== oldDueDate) {
        const deadlineTargets = await getNotificationTargets(
          projectIdStr,
          task._id.toString(),
          "taskDeadlineUpdated",
        );
        await createNotification({
          title: `Task Deadline Changed: ${task.title}`,
          message: `${updaterName} updated deadline for "${task.title}" in "${projectName}"`,
          type: "taskDeadlineUpdated",
          activityType: "deadline",
          targetUserIds: deadlineTargets,
          taskId: task._id,
          projectId: task.projectId._id,
          performedBy: req.user.id,
          metadata: { oldDueDate, newDueDate: req.body.dueDate },
        });
      }

      // Specialized status/assignment/deadline notifications above are enough.
      // Only emit a generic update when another task field actually changed.
      const genericChangedFields = Object.keys(req.body).filter(
        (field) => !["status", "assignees", "dueDate"].includes(field),
      );
      if (genericChangedFields.length > 0) {
        const updateTargets = await getNotificationTargets(
          projectIdStr,
          task._id.toString(),
          "taskUpdated",
        );
        await createNotification({
          title: `Task Updated: ${task.title}`,
          message: `${updaterName} updated "${task.title}" in "${projectName}"`,
          type: "taskUpdated",
          activityType: "update",
          targetUserIds: updateTargets,
          taskId: task._id,
          projectId: task.projectId._id,
          performedBy: req.user.id,
          metadata: {
            updatedBy: updaterName,
            changes: genericChangedFields.join(", "),
          },
        });
      }
    } catch (notifError) {
      console.warn("Update notification failed:", notifError.message);
    }

    emitTaskRealtime({
      action: "updated",
      taskId: task._id,
      projectId: task.projectId?._id || task.projectId,
      occurredAt: Date.now(),
      performedBy: req.user.id,
      newStatus: req.body?.status,
    });

    res.json({
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    console.error("TASK UPDATE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
// ================= DELETE TASK =================
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const isCreator = task.createdBy?.toString() === req.user.id;

    if (req.user.role !== "ADMIN" && req.user.role !== "PM" && !isCreator) {
      return res.status(403).json({
        message: "Access denied: Only ADMIN, PM or creator can delete",
      });
    }

    // 🔔 NOTIFY before delete: PM/ADMIN + assignees + project team
    await task.populate([
      { path: "assignees", select: "_id" },
      { path: "projectId", select: "name projectLead createdBy teamMembers" },
    ]);

    const project = await Project.findById(task.projectId).select(
      "name projectLead createdBy teamMembers",
    );

    const targetUserIds = new Set();

    // Assignees
    task.assignees.forEach((a) => targetUserIds.add(a._id));

    // PM/ADMIN + project lead/creator/team
    if (project.projectLead) targetUserIds.add(project.projectLead);
    targetUserIds.add(project.createdBy);
    project.teamMembers.forEach((m) => targetUserIds.add(m._id));

    const { default: createNotification } =
      await import("../utils/createNotification.js");
    await createNotification({
      title: `Task Deleted: ${task.title}`,
      message: `${req.user.name} deleted task "${task.title}" from project "${project.name}"`,
      type: "taskDeleted",
      activityType: "delete",
      targetUserIds: Array.from(targetUserIds).filter(Boolean),
      taskId: task._id,
      projectId: project._id,
      performedBy: req.user.id,
      metadata: { deletedBy: req.user.name },
    });

    await Task.findByIdAndDelete(id);

    emitTaskRealtime({
      action: "deleted",
      taskId: task._id,
      projectId: task.projectId?._id || task.projectId,
      occurredAt: Date.now(),
      performedBy: req.user.id,
    });

    res.json({
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("TASK DELETE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
// ================= ADD COMMENT =================
export const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim().length < 3) {
      return res.status(400).json({
        message: "Comment must be at least 3 characters",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    task.comments.push({
      user: req.user.id,
      text: text.trim(),
    });

    await task.save();
    await task.populate("comments.user", "name role");

    // 🔔 NOTIFICATION: Notify assignees about new comment (using createNotification)
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");
      const project = await Project.findById(task.projectId).select("name");
      const commenterName = req.user.name || "Someone";

      const targetUserIds = await getNotificationTargets(
        task.projectId,
        task._id,
        "taskCommentAdded",
      );
      await createNotification({
        title: `New Comment on ${task.title}`,
        message: `${commenterName} commented on your task "${task.title}"`,
        type: "taskCommentAdded",
        activityType: "comment",
        targetUserIds,
        taskId: task._id,
        projectId: task.projectId,
        performedBy: req.user.id,
        metadata: {
          commenter: commenterName,
          commentPreview: text.substring(0, 100),
          projectName: project.name,
        },
      });
    } catch (notifError) {
      console.warn("Comment notification failed:", notifError.message);
    }

    res.status(201).json({
      message: "Comment added successfully",
      data: task.comments,
    });
  } catch (error) {
    console.error("ADD COMMENT ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

export const qaAssignTester = async (req, res) => {
  try {
    const { id } = req.params;
    const { qaTesterId } = req.body;

    if (!qaTesterId) {
      return res.status(400).json({ message: "qaTesterId is required" });
    }

    const task = await Task.findById(id)
      .populate("assignees", "_id role")
      .populate("projectId", "teamMembers");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const project = task.projectId;
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const qaTester = await User.findById(qaTesterId).select("_id role");
    if (!qaTester) {
      return res.status(404).json({
        message: "QA tester not found",
      });
    }

    // Accept all QA-like roles
    const role = String(qaTester.role || "")
      .trim()
      .toUpperCase();

    const allowedQaRoles = ["QA", "TESTER", "QA_ENGINEER", "QA ENGINEER"];

    if (!allowedQaRoles.includes(role)) {
      console.log("INVALID QA ROLE:", qaTester.role);

      return res.status(400).json({
        message: `Invalid QA role: ${qaTester.role}`,
      });
    }

    if (!allowedQaRoles.includes(qaTester.role)) {
      return res.status(400).json({
        message: "Selected user is not a QA",
      });
    }
    const teamMemberIds = (project.teamMembers || []).map((m) => m.toString());
    if (!teamMemberIds.includes(qaTester._id.toString())) {
      return res
        .status(400)
        .json({ message: "QA tester must be in the project team" });
    }

    const requesterIsAssignee = (task.assignees || []).some(
      (a) => (a?._id || a)?.toString() === req.user.id.toString(),
    );
    const requesterIsCreator =
      (task.createdBy?._id || task.createdBy)?.toString() ===
      req.user.id.toString();
    const requesterIsAdmin = req.user.role === "ADMIN";
    const requesterIsPm = req.user.role === "PM";
    const requesterIsDeveloper = req.user.role === "DEVELOPER";

    if (
      !requesterIsAdmin &&
      !requesterIsPm &&
      !requesterIsDeveloper &&
      !requesterIsAssignee &&
      !requesterIsCreator
    ) {
      return res.status(403).json({ message: "Access denied" });
    }

    const currentAssigneeIds = (task.assignees || []).map((a) =>
      (a?._id || a).toString(),
    );
    if (!currentAssigneeIds.includes(qaTester._id.toString())) {
      task.assignees = [
        ...new Set([
          ...(task.assignees || []).map((a) => (a?._id || a).toString()),
          qaTester._id.toString(),
        ]),
      ];
    }

    const oldStatus = task.status;

    task.status = "QA_TESTING";

    await task.save();
    console.log("QA TASK UPDATED:", {
      taskId: task._id,
      status: task.status,
      assignees: task.assignees,
    });
    const updated = await Task.findById(id)
      .populate("assignees", "name email role _id")
      .populate("projectId", "name _id projectLead createdBy teamMembers")
      .populate("createdBy", "name email role")
      .populate("closedBy", "name email role")
      .exec();

    // ================= NOTIFICATIONS =================
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");

      const projectIdStr = updated?.projectId?._id?.toString();
      const projectName = updated?.projectId?.name || "Project";
      const performedBy = req.user.id;
      const updaterName = req.user.name || "Someone";

      // 1) Selected QA tester only
      const qaTargetUserIds = [qaTesterId];
      await createNotification({
        title: `Task moved to QA Testing: ${updated.title}`,
        message: `${updaterName} moved "${updated.title}" to QA Testing in "${projectName}"`,
        type: "qaAlert",
        activityType: "qa_assign",
        targetUserIds: qaTargetUserIds,
        taskId: updated._id,
        projectId: projectIdStr,
        performedBy,
        metadata: {
          oldStatus,
          newStatus: "QA_TESTING",
          assignedQA: qaTesterId,
        },
      });

      // 2) Notify PM/Admin (+ project team when available via dynamic targets)
      // Uses the existing dynamic target builder so RBAC/business logic stays consistent.
      const pmAdminAndTeamTargets = projectIdStr
        ? await getNotificationTargets(
            projectIdStr,
            updated._id.toString(),
            "taskQaAssigned",
          )
        : [];

      if (pmAdminAndTeamTargets?.length) {
        await createNotification({
          title: `QA Assignment Required: ${updated.title}`,
          message: `${updaterName} assigned QA tester and moved "${updated.title}" to QA Testing in "${projectName}"`,
          type: "qaAlert",
          activityType: "qa_assign",
          targetUserIds: pmAdminAndTeamTargets,
          taskId: updated._id,
          projectId: projectIdStr,
          performedBy,
          metadata: {
            oldStatus,
            newStatus: "QA_TESTING",
            assignedQA: qaTesterId,
          },
        });
      }
    } catch (notifErr) {
      console.warn("QA assign notifications failed:", notifErr.message);
    }

    emitTaskRealtime({
      action: "status",
      taskId: updated?._id || id,
      projectId: updated?.projectId?._id,
      occurredAt: Date.now(),
      performedBy: req.user.id,
      newStatus: "QA_TESTING",
    });

    return res.json({ message: "QA assignment saved", data: updated });
  } catch (error) {
    console.error("QA ASSIGN ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
// GET - QA dashboard tasks (QA users only)
export const getQaTasks = async (req, res) => {
  try {
    const qaId = req.user.id;

    // QA dashboard should keep showing tasks even after QA marks them as DONE.
    // Previously it returned only QA_TESTING tasks, so DONE tasks disappeared.
    const tasks = await Task.find({
      // QA dashboard should keep showing tasks even after QA moves them
      // across statuses. Include all statuses QA users should see.
      status: {
        $in: ["TODO", "IN_PROGRESS", "ON_HOLD", "QA_TESTING", "DONE"],
      },
      assignees: qaId,
    })
      .populate("assignees", "name email role _id")
      .populate("projectId", "name _id projectLead createdBy teamMembers")
      .populate("createdBy", "name email role")
      .populate("closedBy", "name email role")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: tasks });
  } catch (error) {
    console.error("GET QA TASKS ERROR:", error.message);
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
