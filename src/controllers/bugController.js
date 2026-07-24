import Bug from "../models/bugModel.js";
import Task from "../models/taskModel.js";
import User from "../models/userModel.js";

import Project from "../models/projectModel.js";
import {
  createReadUrl,
  deleteAttachments,
  uploadAttachment,
} from "../config/blobStorage.js";

const isSameId = (a, b) => {
  if (!a || !b) return false;
  // Handle ObjectId and string comparisons
  const aId = a._id ? a._id : a;
  const bId = b._id ? b._id : b;
  return aId.toString() === bId.toString();
};

const isProjectAssignedToUser = (project, userId) =>
  isSameId(project?.createdBy, userId) ||
  isSameId(project?.projectLead, userId) ||
  (project?.teamMembers || []).some((member) => isSameId(member, userId));

const refreshBugAttachmentUrls = (bug) => {
  for (const attachment of bug?.attachments || []) {
    if (attachment.blobName) attachment.url = createReadUrl(attachment.blobName);
  }
  return bug;
};

const getReporterId = (bug) =>
  bug?.reportedBy && typeof bug.reportedBy === "object"
    ? bug.reportedBy._id
    : bug?.reportedBy;

const canManageBug = ({ role, userId, bug, project }) => {
  if (role === "ADMIN") return true;
  if (role === "PM") return isProjectAssignedToUser(project, userId);
  if (role === "QA") {
    const reporterId = getReporterId(bug);
    return isSameId(reporterId, userId);
  }
  return false;
};

// ================= CREATE BUG =================
export const createBug = async (req, res) => {
  const uploadedBlobNames = [];
  try {
    const { title, description, severity, taskId, status, attachments } =
      req.body;
    const reportedBy = req.user.id;

    if (!["QA", "DEVELOPER", "PM", "ADMIN"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const project = await Project.findById(task.projectId);

    if (!project) {
      return res.status(404).json({
        message: "Project not found",
      });
    }

    const isMember = isProjectAssignedToUser(project, req.user.id);

    if (!isMember && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const allowedBugExtensions = new Set(["csv", "xls", "xlsx"]);
    const incomingAttachments = Array.isArray(attachments) ? attachments : [];
    const preparedAttachments = incomingAttachments.map((file) => ({
      ...file,
      extension: String(file.fileName || "").split(".").pop().toLowerCase(),
      buffer: Buffer.from(file.contentBase64 || "", "base64"),
    }));
    const totalSize = preparedAttachments.reduce(
      (sum, file) => sum + file.buffer.length,
      0,
    );
    const invalidFile = preparedAttachments.find(
      (file) =>
        !allowedBugExtensions.has(file.extension) ||
        !file.buffer.length ||
        file.buffer.length > 10 * 1024 * 1024,
    );
    if (invalidFile || totalSize > 30 * 1024 * 1024) {
      return res.status(400).json({
        message: invalidFile
          ? `File "${invalidFile.fileName}" is not an allowed bug attachment`
          : "Bug attachments cannot exceed 30 MB in total",
      });
    }

    const uploadedAttachments = [];
    for (const file of preparedAttachments) {
      const uploaded = await uploadAttachment({
        buffer: file.buffer,
        fileName: file.fileName,
        mimeType: file.mimeType,
        scope: "bugs",
        parentId: taskId,
      });
      uploadedBlobNames.push(uploaded.blobName);
      uploadedAttachments.push({
        fileName: file.fileName,
        fileSize: file.buffer.length,
        mimeType: file.mimeType,
        url: uploaded.url,
        blobName: uploaded.blobName,
        uploadedAt: new Date(),
      });
    }

    const bug = await Bug.create({
      title,
      description,
      severity: severity || "MEDIUM",
      status: status || undefined,
      taskId,
      reportedBy,
      attachments: uploadedAttachments,
    });

    // 🔔 NOTIFY DEVELOPER/PM about new bug
    const { default: createNotification } =
      await import("../utils/createNotification.js");
    const { getNotificationTargets } =
      await import("../utils/notificationTargets.js");
    const targetUserIds = await getNotificationTargets(
      project._id,
      task._id,
      "bugReported",
    );
    await createNotification({
      title: `New Bug Reported: ${title}`,
      message: `QA reported bug "${title}" on task "${task.title}" (Severity: ${bug.severity})`,
      type: "bugCreated",
      activityType: "create",
      targetUserIds,
      taskId: bug.taskId,
      projectId: project._id,
      bugId: bug._id,
      performedBy: reportedBy,
      metadata: { severity: bug.severity, status: "OPEN" },
    });

    await bug.populate([
      {
        path: "taskId",
        select: "title projectId status",
        populate: {
          path: "projectId",
          select: "name",
        },
      },
      {
        path: "reportedBy",
        select: "name email role",
      },
    ]);

    res.status(201).json({
      message: "Bug reported successfully",
      data: refreshBugAttachmentUrls(bug),
    });
  } catch (error) {
    await deleteAttachments(uploadedBlobNames).catch(() => {});
    console.error("Create bug error:", error);
    res.status(500).json({
      message: "Server error creating bug",
    });
  }
};
// ================= GET BUGS (QA RBAC) =================
export const getBugs = async (req, res) => {
  try {
    const { status, severity, taskId } = req.query;
    let filter = {};

    // Role visibility:
    // - ADMIN: all bugs
    // - QA: only bugs they reported
    // - PM: bugs in projects they created/lead/are assigned to, plus their own
    // - other roles: project/task-based access
    if (req.user.role !== "ADMIN") {
      if (req.user.role === "QA") {
        filter.reportedBy = req.user.id;
      } else {
        const userProjects = await Project.find({
          $or: [
            { createdBy: req.user.id },
            { projectLead: req.user.id },
            { teamMembers: req.user.id },
          ],
        }).select("_id");

        const projectIds = userProjects.map((p) => p._id);

        // Get tasks inside accessible projects
        const tasks = await Task.find({
          projectId: { $in: projectIds },
        }).select("_id");

        const taskIds = tasks.map((t) => t._id);

        if (req.user.role === "PM") {
          filter.taskId = { $in: taskIds };
        } else {
          filter.$or = [
            { reportedBy: req.user.id },
            { taskId: { $in: taskIds } },
          ];
        }
      }
    }

    // Apply filters
    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (severity && severity !== "ALL") {
      filter.severity = severity;
    }

    if (taskId) {
      if (filter.taskId?.$in) {
        filter.taskId = {
          $in: filter.taskId.$in.filter((id) => isSameId(id, taskId)),
        };
      } else if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { taskId }];
        delete filter.$or;
      } else {
        filter.taskId = taskId;
      }
    }

    const bugs = await Bug.find(filter)
      .populate({
        path: "taskId",
        select: "title projectId status",
        populate: {
          path: "projectId",
          select: "name",
        },
      })
      .populate("reportedBy", "name email role")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      message: "Bugs fetched successfully",
      data: bugs.map(refreshBugAttachmentUrls),
    });
  } catch (error) {
    console.error("Get bugs error:", error);
    res.status(500).json({
      message: "Server error fetching bugs",
    });
  }
};

// ================= UPDATE BUG STATUS =================
export const updateBug = async (req, res) => {
  try {
    const { title, description, severity, status, attachments } = req.body;
    const bugId = req.params.id;

    const bug = await Bug.findById(bugId).populate([
      {
        path: "taskId",
        select: "projectId title",
      },
      {
        path: "reportedBy",
        select: "_id",
      },
    ]);

    // Validate attachment metadata when an existing bug is updated.
    if (typeof attachments !== "undefined") {
      if (!Array.isArray(attachments)) {
        return res.status(400).json({ message: "Invalid attachments format" });
      }

      const allowedKeys = new Set([
        "fileName",
        "fileSize",
        "mimeType",
        "url",
        "blobName",
        "uploadedAt",
      ]);

      // Tolerant normalization:
      // - server may receive attachment objects with extra keys (e.g. from CSV import)
      // - keep only supported keys instead of rejecting the whole update
      const normalizedAttachments = [];

      for (const att of attachments) {
        if (!att || typeof att !== "object" || Array.isArray(att)) {
          return res.status(400).json({ message: "Invalid attachment item" });
        }

        const normalized = {};
        for (const [k, v] of Object.entries(att)) {
          if (allowedKeys.has(k)) normalized[k] = v;
        }

        // Light type checks on present fields
        if (
          "fileSize" in normalized &&
          typeof normalized.fileSize !== "number"
        ) {
          return res
            .status(400)
            .json({ message: "Invalid attachment fileSize" });
        }
        if ("url" in normalized && typeof normalized.url !== "string") {
          return res.status(400).json({ message: "Invalid attachment url" });
        }

        // If we end up with an empty object, treat it as invalid
        if (Object.keys(normalized).length === 0) {
          return res.status(400).json({ message: "Invalid attachment item" });
        }

        normalizedAttachments.push(normalized);
      }

      // Replace the raw attachments with normalized version
      req.body.attachments = normalizedAttachments;
    }

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found",
      });
    }

    // Permission check - validate based on role
    // Note: task/project might be deleted, but we can still allow deletion based on role
    
    if (req.user.role === "ADMIN") {
      // ADMIN can edit any bug - no further checks needed
    } else if (req.user.role === "PM") {
      // PM can only edit bugs in their assigned projects (if project still exists)
      if (bug.taskId) {
        const projectId = bug.taskId.projectId;
        if (projectId) {
          const project = await Project.findById(projectId);
          if (project && !isProjectAssignedToUser(project, req.user.id)) {
            return res.status(403).json({
              message: "Access denied: PM can only edit bugs in assigned projects",
            });
          }
        }
        // If project doesn't exist, allow PM to edit (graceful degradation)
      }
    } else if (req.user.role === "QA") {
      // QA can only edit their own bug reports
      const reporterId = getReporterId(bug);
      if (!isSameId(reporterId, req.user.id)) {
        return res.status(403).json({
          message: "Access denied: QA can only edit their own bug reports",
        });
      }
    } else {
      // Other roles cannot edit
      return res.status(403).json({
        message: "Access denied: Only ADMIN, PM, and QA can edit bug reports",
      });
    }

    const oldStatus = bug.status;

    // Update allowed fields
    if (typeof title !== "undefined") bug.title = title;
    if (typeof description !== "undefined") bug.description = description;
    if (typeof severity !== "undefined") bug.severity = severity;
    if (typeof status !== "undefined") bug.status = status;
    if (typeof attachments !== "undefined") {
      bug.attachments = Array.isArray(attachments)
        ? req.body.attachments || attachments
        : undefined;
    }

    await bug.save();

    await bug.populate([
      {
        path: "taskId",
        select: "title projectId status",
        populate: {
          path: "projectId",
          select: "name",
        },
      },
      {
        path: "reportedBy",
        select: "name email role",
      },
    ]);

    if (typeof status !== "undefined" && status && status !== oldStatus) {
      try {
        const { default: createNotification } =
          await import("../utils/createNotification.js");
        const { getNotificationTargets } =
          await import("../utils/notificationTargets.js");
        const projectId = bug.taskId?.projectId?._id || bug.taskId?.projectId;
        const targetUserIds = await getNotificationTargets(
          projectId,
          bug.taskId?._id,
          "bugStatusChanged",
        );

        await createNotification({
          title: `Bug Status Updated: ${bug.title}`,
          message: `${req.user.name} changed bug "${bug.title}" from "${oldStatus}" to "${bug.status}" on task "${bug.taskId?.title}"`,
          type: "bugStatusChanged",
          activityType: "status_change",
          targetUserIds,
          taskId: bug.taskId?._id,
          projectId,
          bugId: bug._id,
          performedBy: req.user.id,
          metadata: {
            oldStatus,
            newStatus: bug.status,
            taskTitle: bug.taskId?.title,
          },
        });
      } catch (notifError) {
        console.warn("Bug update notification failed:", notifError.message);
      }
    }

    res.json({
      message: "Bug updated successfully",
      data: refreshBugAttachmentUrls(bug),
    });
  } catch (error) {
    console.error("Update bug error:", error.message, error.stack);
    res.status(500).json({
      message: "Server error updating bug",
      error: error.message,
    });
  }
};

// ================= DELETE BUG =================
export const deleteBug = async (req, res) => {
  try {
    const bugId = req.params.id;

    const bug = await Bug.findById(bugId).populate([
      {
        path: "taskId",
        select: "projectId title",
      },
      {
        path: "reportedBy",
        select: "_id",
      },
    ]);

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found",
      });
    }

    // Permission check - can check even if task/project is missing
    // ADMIN: can delete all bugs
    // PM: can delete bugs (we'll check project if it exists)
    // QA/Others: cannot delete
    
    if (req.user.role !== "ADMIN" && req.user.role !== "PM") {
      return res.status(403).json({
        message: "Access denied: Only ADMIN and PM can delete bug reports",
      });
    }

    // For PM, verify they're assigned to the project (if project still exists)
    if (req.user.role === "PM" && bug.taskId) {
      const projectId = bug.taskId.projectId;
      if (projectId) {
        const project = await Project.findById(projectId);
        if (project && !isProjectAssignedToUser(project, req.user.id)) {
          return res.status(403).json({
            message: "Access denied: PM can only delete bugs in assigned projects",
          });
        }
      }
      // If project doesn't exist, allow PM to delete (graceful degradation)
    }

    await Bug.findByIdAndDelete(bugId);

    // 🔔 Optional: notify reporter about deletion
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const reportedById = bug.reportedBy?._id || bug.reportedBy;
      await createNotification({
        title: `Bug Deleted: ${bug.title}`,
        message: `Bug "${bug.title}" has been deleted by ${req.user.name}.`,
        type: "bugDeleted",
        activityType: "delete",
        targetUserIds: reportedById ? [reportedById] : [],
        bugId: bug._id,
        performedBy: req.user.id,
      });
    } catch (notifError) {
      console.warn("Delete notification failed:", notifError.message);
      // Don't fail the deletion if notification fails
    }

    res.json({
      message: "Bug deleted successfully",
      data: { _id: bugId },
    });
  } catch (error) {
    console.error("Delete bug error:", error.message, error.stack);
    res.status(500).json({
      message: "Server error deleting bug",
      error: error.message,
    });
  }
};
