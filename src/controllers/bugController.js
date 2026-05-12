import Bug from "../models/bugModel.js";
import Task from "../models/taskModel.js";
import User from "../models/userModel.js";
import Project from "../models/projectModel.js";

// ================= CREATE BUG =================
export const createBug = async (req, res) => {
  try {
    const { title, description, severity, taskId } = req.body;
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

    const isMember =
      project.createdBy?.toString() === req.user.id ||
      project.projectLead?.toString() === req.user.id ||
      project.teamMembers.some((m) => m.toString() === req.user.id);

    if (!isMember && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const bug = await Bug.create({
      title,
      description,
      severity: severity || "MEDIUM",
      taskId,
      reportedBy,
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
      { path: "taskId", select: "title projectId status" },
      { path: "reportedBy", select: "name email role" },
      { path: "taskId.projectId", select: "name" },
    ]);

    res.status(201).json({
      message: "Bug reported successfully",
      data: bug,
    });
  } catch (error) {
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

    // Admin sees all bugs
    if (req.user.role !== "ADMIN") {
      // Get accessible projects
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

      filter.$or = [{ reportedBy: req.user.id }, { taskId: { $in: taskIds } }];
    }

    // Apply filters
    if (status && status !== "ALL") {
      filter.status = status;
    }

    if (severity && severity !== "ALL") {
      filter.severity = severity;
    }

    if (taskId) {
      filter.taskId = taskId;
    }

    const bugs = await Bug.find(filter)
      .populate("taskId", "title projectId status")
      .populate("reportedBy", "name email role")
      .populate("taskId.projectId", "name")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      message: "Bugs fetched successfully",
      data: bugs,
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
    const { status } = req.body;
    const bugId = req.params.id;

    const bug = await Bug.findById(bugId).populate("taskId", "projectId title");

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found",
      });
    }

    const isReporter = bug.reportedBy.toString() === req.user.id;

    const project = await Project.findById(bug.taskId.projectId);

    if (!project) {
      return res.status(404).json({
        message: "Project not found",
      });
    }

    const isMember =
      project.createdBy?.toString() === req.user.id ||
      project.projectLead?.toString() === req.user.id ||
      project.teamMembers.some((m) => m.toString() === req.user.id);

    if (!isReporter && !isMember && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied: Cannot update this bug",
      });
    }

    const oldStatus = bug.status;
    bug.status = status || bug.status;

    await bug.save();

    await bug.populate([
      {
        path: "taskId",
        select: "title projectId status",
      },
      {
        path: "reportedBy",
        select: "name email role",
      },
      {
        path: "taskId.projectId",
        select: "name",
      },
    ]);

    if (status && status !== oldStatus) {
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
      data: bug,
    });
  } catch (error) {
    console.error("Update bug error:", error);
    res.status(500).json({
      message: "Server error updating bug",
    });
  }
};

// ================= DELETE BUG (ADMIN ONLY) =================
export const deleteBug = async (req, res) => {
  try {
    const bugId = req.params.id;

    // Only ADMIN can delete bugs
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Access denied: Only administrators can delete bug reports",
      });
    }

    const bug = await Bug.findById(bugId);

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found",
      });
    }

    await Bug.findByIdAndDelete(bugId);

    // 🔔 Optional: notify reporter about deletion
    const { default: createNotification } =
      await import("../utils/createNotification.js");
    await createNotification({
      title: `Bug Deleted: ${bug.title}`,
      message: `Bug "${bug.title}" has been deleted by an administrator.`,
      type: "bugDeleted",
      activityType: "delete",
      targetUserIds: [bug.reportedBy],
      bugId: bug._id,
      performedBy: req.user.id,
    });

    res.json({
      message: "Bug deleted successfully",
      data: { _id: bugId },
    });
  } catch (error) {
    console.error("Delete bug error:", error);
    res.status(500).json({
      message: "Server error deleting bug",
    });
  }
};
