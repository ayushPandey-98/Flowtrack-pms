import Task from "../models/taskModel.js";
import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Notification from "../models/notificationModel.js";

// ================= CREATE TASK =================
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
      dueDate,
      status,
    } = req.body;

    if (!title || !projectId || !assignees?.length || !dueDate) {
      return res.status(400).json({
        message:
          "Title, projectId, assignees (array), and dueDate are required",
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

    const invalid = users.filter((u) => u.role === "ADMIN" || u.role === "PM");

    if (invalid.length > 0) {
      return res.status(400).json({
        message: "Invalid assignees: Must be DEVELOPER / QA / BUSINESS_USER",
      });
    }

    const task = await Task.create({
      title,
      description: description || "",
      projectId,
      assignees,
      createdBy: req.user.id,
      priority: priority || "Medium",
      dueDate: new Date(dueDate),
      status: status || "TODO",
      assignedAt: new Date(),
    });

    await task.populate([
      { path: "assignees", select: "name email role" },
      { path: "projectId", select: "name" },
      { path: "createdBy", select: "name email" },
    ]);

    // 🔔 NOTIFICATION: Notify assignees + PM about new task
    const { default: createNotification } = await import("../utils/createNotification.js");
    const { getNotificationTargets } = await import("../utils/notificationTargets.js");
    const targetUserIds = await getNotificationTargets(task.projectId._id, task._id, 'taskCreated');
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
    const { projectId } = req.query;
    let tasks = [];

    // Admin sees all tasks
    if (req.user.role === "ADMIN" || req.user.role === "PM") {
      const filter = {};

      if (projectId) {
        filter.projectId = projectId;
      }

      tasks = await Task.find(filter)
        .populate("assignees", "name email role")
        .populate("projectId", "name")
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 });
    }

    // ================= DEVELOPER / QA =================
    else {
      // Assigned tasks
      const assignedFilter = {
        assignees: req.user.id,
      };

      if (projectId) {
        assignedFilter.projectId = projectId;
      }

      const assignedTasks = await Task.find(assignedFilter)
        .populate("assignees", "name email role")
        .populate("projectId", "name")
        .populate("createdBy", "name email");

      // User projects
      const userProjects = await Project.find({
        $or: [
          { createdBy: req.user.id },
          { projectLead: req.user.id },
          { teamMembers: req.user.id },
        ],
      }).select("_id");

      const projectIds = userProjects.map((p) => p._id);

      const projectFilter = {
        projectId: { $in: projectIds },
      };

      if (projectId) {
        projectFilter.projectId = projectId;
      }

      const projectTasks = await Task.find(projectFilter)
        .populate("assignees", "name email role")
        .populate("projectId", "name")
        .populate("createdBy", "name email");

      const map = new Map();

      [...assignedTasks, ...projectTasks].forEach((task) => {
        map.set(task._id.toString(), task);
      });

      tasks = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      );
    }

    res.json({
      success: true,
      data: tasks,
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
      .populate("projectId", "name")
      .populate("createdBy", "name email")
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
        message: "Access denied",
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

    const task = await Task.findById(id).populate('assignees');

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const isAssignee = task.assignees.some((a) => a._id?.toString() === req.user.id.toString());
    const isCreator = task.createdBy?.toString() === req.user.id.toString();
    const isAdmin = req.user.role === "ADMIN";
    const isPM = req.user.role === "PM";

    console.log(`🔧 Task ${id} auth: isAssignee=${isAssignee}, isCreator=${isCreator}, role=${req.user.role}`);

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
      dueDate,
      status,
    } = req.body;

    // Capture old values BEFORE applying updates
    const oldStatus = task.status;
    const oldDueDate = task.dueDate?.toISOString();
    const oldAssignees = [...task.assignees.map(a => a.toString())];

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (projectId) task.projectId = projectId;
    if (assignees) task.assignees = assignees;
    if (priority) task.priority = priority;
    if (dueDate) task.dueDate = new Date(dueDate);
    if (status) task.status = status;

    await task.save();

    await task.populate([
      { path: "assignees", select: "name email role _id" },
      { path: "projectId", select: "name _id" },
      { path: "createdBy", select: "name email" },
    ]);

    // 🔔 NOTIFICATIONS - AFTER SAVE & POPULATE (FIX 500 ERROR)
    try {
      const { default: createNotification } = await import("../utils/createNotification.js");
      const { getNotificationTargets } = await import("../utils/notificationTargets.js");
      const projectIdStr = task.projectId._id.toString();
      const projectName = task.projectId.name;
      const updaterName = req.user.name || "Someone";

      // Status change
      if (req.body.status && req.body.status !== oldStatus) {
        const targetUserIds = await getNotificationTargets(projectIdStr, task._id.toString(), 'taskStatusChanged');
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
        const newAssignees = req.body.assignees.map(id => id.toString());
        const addedAssignees = newAssignees.filter(id => !oldAssignees.includes(id));
        
        for (const newAssigneeId of addedAssignees) {
          const assigneeTargets = await getNotificationTargets(projectIdStr, task._id.toString(), 'taskAssigned');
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
        const deadlineTargets = await getNotificationTargets(projectIdStr, task._id.toString(), 'taskDeadlineUpdated');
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

      // Generic update (always)
      if (Object.keys(req.body).length > 0) {
        const updateTargets = await getNotificationTargets(projectIdStr, task._id.toString(), 'taskUpdated');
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
            changes: Object.keys(req.body).join(", "),
          },
        });
      }
    } catch (notifError) {
      console.warn("Update notification failed:", notifError.message);
    }

    res.json({
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    console.error("TASK UPDATE ERROR:", error.message);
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
      const { default: createNotification } = await import('../utils/createNotification.js');
      const { getNotificationTargets } = await import('../utils/notificationTargets.js');
      const project = await Project.findById(task.projectId).select("name");
      const commenterName = req.user.name || "Someone";
      
      const targetUserIds = await getNotificationTargets(task.projectId, task._id, 'taskCommentAdded');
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
          projectName: project.name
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

    res.json({
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("TASK DELETE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
