import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";

/**
 * Get project IDs that a user has access to based on their role
 * - ADMIN: All projects
 * - PM: Projects they created or lead
 * - DEVELOPER/QA: Projects they're assigned to
 */
const getUserAccessibleProjectIds = async (userId, userRole) => {
  if (userRole === "ADMIN") {
    // Admin sees all projects
    const allProjects = await Project.find().select("_id");
    return allProjects.map((p) => p._id);
  }

  if (userRole === "PM") {
    // PM sees projects they created or lead
    const pmProjects = await Project.find({
      $or: [{ createdBy: userId }, { projectLead: userId }],
    }).select("_id");
    return pmProjects.map((p) => p._id);
  }

  // DEVELOPER/QA: See projects they're assigned to
  const userProjects = await Project.find({
    teamMembers: userId,
  }).select("_id");
  return userProjects.map((p) => p._id);
};

/**
 * Build filter based on user role for notifications
 */
const buildRoleBasedFilter = async (userId, userRole) => {
  const accessibleProjectIds = await getUserAccessibleProjectIds(
    userId,
    userRole,
  );

  if (userRole === "ADMIN") {
    // ADMIN: See only their own notifications (createNotification already creates per-user docs)
    return { userId };
  }

  if (userRole === "PM") {
    // PM: See notifications for projects they created/lead + direct user notifications
    const pmProjectIds = await Project.find({
      $or: [{ createdBy: userId }, { projectLead: userId }],
    }).select("_id");
    const pmProjectObjectIds = pmProjectIds.map((p) => p._id);

    return {
      $or: [
        { userId },
        {
          projectId: { $in: pmProjectObjectIds },
          roleTargets: { $in: [userRole] },
        },
      ],
    };
  }

  // DEVELOPER/QA: See only project-related notifications
  return {
    $or: [
      { userId },
      {
        projectId: { $in: accessibleProjectIds },
        roleTargets: { $in: [userRole] },
      },
    ],
  };
};

// ================= GET USER NOTIFICATIONS =================
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const {
      page = 1,
      limit = 20,
      unreadOnly = "false",
      readOnly = "false",
    } = req.query;
    const skip = (page - 1) * limit;

    // Build role-based filter
    const baseFilter = await buildRoleBasedFilter(userId, userRole);

    // Add unread filter if requested
    if (unreadOnly === "true") {
      baseFilter.isRead = false;
    } else if (readOnly === "true") {
      baseFilter.isRead = true;
    }

    // console.log(`🔍 [${userRole}] Notification filter:`, JSON.stringify(baseFilter, null, 2));

    const notifications = await Notification.find(baseFilter)
      .populate("userId", "name email role")
      .populate("performedBy", "name email role")
      .populate("taskId", "title status assignees projectId")
      .populate("projectId", "name status")
      .populate("sprintId", "name status")
      .populate("bugId", "title status")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip(skip * 1);

    const totalCount = await Notification.countDocuments(baseFilter);

    // Calculate unreadCount with role-based filter
    const unreadFilter = { ...baseFilter, isRead: false };
    const unreadCount = await Notification.countDocuments(unreadFilter);

    // console.log(`📊 [${userRole}] Found ${notifications.length} notifications, ${unreadCount} unread`);

    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
      },
    });
  } catch (error) {
    console.error("GET NOTIFICATIONS ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ================= MARK AS READ =================
export const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { notificationId, all = "false" } = req.body;

    if (all === "true") {
      // Mark ALL user notifications as read
      await Notification.updateMany(
        { userId, isRead: false },
        { isRead: true },
      );
      return res.json({
        success: true,
        message: "All notifications marked as read",
      });
    }

    if (!notificationId) {
      return res.status(400).json({ error: "notificationId required" });
    }

    // Mark single notification as read
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isRead: true },
      { new: true },
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    console.error("MARK READ ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ================= CLEAR ALL NOTIFICATIONS =================
export const clearAll = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await Notification.deleteMany({
      userId,
      isRead: false, // Only delete unread to keep history
    });

    res.json({
      success: true,
      message: `Cleared ${result.deletedCount} notifications`,
    });
  } catch (error) {
    console.error("CLEAR NOTIFICATIONS ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ================= GET UNREAD COUNT =================
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Build role-based filter for unread count
    const unreadFilter = await buildRoleBasedFilter(userId, userRole);
    unreadFilter.isRead = false;

    const unreadCount = await Notification.countDocuments(unreadFilter);

    // console.log(`📊 [${userRole}] Unread badge: ${unreadCount}`);

    res.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error("UNREAD COUNT ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};
