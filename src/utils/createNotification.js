import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";
import getNotificationTargets from "./notificationTargets.js";

export const createNotification = async (options = {}) => {
  let userIds = [];

  try {
    const {
      title,
      message,
      type,
      activityType = "create",

      roleTargets = [],
      targetUserIds = [],

      taskId = null,
      projectId = null,
      sprintId = null,
      bugId = null,

      performedBy = null,
      metadata = {},

      // By default we only notify Approved users (existing behavior).
      // For approval workflows we need to notify Pending/Rejected users too.
      includeNonApprovedTargets = false,
    } = options;


    // =====================================================
    // Validation
    // =====================================================
    if (!title || !message || !type) {
      throw new Error("Missing required fields: title, message, type");
    }

    if (
      (!Array.isArray(targetUserIds) || targetUserIds.length === 0) &&
      (!Array.isArray(roleTargets) || roleTargets.length === 0)
    ) {
      throw new Error("Either targetUserIds or roleTargets required");
    }

    const userRolesMap = new Map();

    // =====================================================
    // Specific Users
    // =====================================================
    if (Array.isArray(targetUserIds) && targetUserIds.length > 0) {
      const userFilter = {
        _id: { $in: targetUserIds },
      };
      if (!includeNonApprovedTargets) userFilter.approvalStatus = "Approved";

      const users = await User.find(userFilter).select("_id role");


      userIds = users.map((u) => u._id);

      users.forEach((user) => {
        userRolesMap.set(user._id.toString(), [user.role]);
      });


    }

    // =====================================================
    // Role Based Users
    // =====================================================
    else if (Array.isArray(roleTargets) && roleTargets.length > 0) {
      const userFilter = {
        role: { $in: roleTargets },
      };
      if (!includeNonApprovedTargets) userFilter.approvalStatus = "Approved";

      const users = await User.find(userFilter).select("_id role");


      userIds = users.map((u) => u._id);

      users.forEach((user) => {
        userRolesMap.set(user._id.toString(), [user.role]);
      });

      console.log(
        `👥 Role targets (${roleTargets.join(", ")}) → ${userIds.length} users`,
      );
    }

    // =====================================================
    // No Users Found
    // =====================================================
    if (userIds.length === 0) {
      console.log("ℹ️ No notification users found");
      return;
    }

    const actor = performedBy
      ? await User.findById(performedBy).select("name email role")
      : null;
    const actorName =
      actor?.name ||
      metadata?.performedByName ||
      metadata?.actorName ||
      metadata?.updatedBy ||
      metadata?.updater ||
      "System";
    const cleanActorText = (value) =>
      String(value)
        .replace(/\bundefined\b/g, actorName)
        .replace(/^\s*Someone\b/i, actorName);
    const cleanTitle = cleanActorText(title);
    const cleanMessage = cleanActorText(message);

    // =====================================================
    // Prepare Notifications
    // =====================================================
    const notifications = userIds.map((userId) => ({
      userId,
      title: cleanTitle,
      message: cleanMessage,
      type,
      activityType,

      roleTargets: userRolesMap.get(userId.toString()) || ["USER"],

      taskId,
      projectId,
      sprintId,
      bugId,

      performedBy,

      metadata: {
        ...metadata,
        performedByName: actorName || metadata?.performedByName || "System",
        performedByRole: actor?.role || metadata?.performedByRole || null,
        generatedAt: new Date(),
      },

      isRead: false,
    }));

    // =====================================================
    // Save Notifications
    // =====================================================
    const savedNotifications = await Notification.insertMany(notifications, {
      ordered: false,
    });

    const populatedNotifications = await Notification.find({
      _id: { $in: savedNotifications.map((notification) => notification._id) },
    })
      .populate("userId", "name email role")
      .populate("performedBy", "name email role")
      .populate("taskId", "title status assignees projectId")
      .populate("projectId", "name status")
      .populate("sprintId", "name status")
      .populate("bugId", "title status");

    // =====================================================
    // Real-time Push
    // =====================================================
    if (global.io) {
      populatedNotifications.forEach((notification) => {
        const socketUserId = notification.userId?._id || notification.userId;
        global.io
          .to(`user_${socketUserId.toString()}`)
          .emit("newNotification", notification);
      });

    }

  } catch (error) {
    console.error("❌ Notification creation failed:", error.message);
  }
};

/**
 * =====================================================
 * Get Dynamic Project Targets
 * =====================================================
 */
export const getNotificationTargetsHelper = async (
  projectId,
  taskId = null,
  eventType = "general",
) => {
  return await getNotificationTargets(projectId, taskId, eventType);
};

/**
 * =====================================================
 * Ready-made Presets
 * =====================================================
 */

export const notify = {
  /**
   * Admin Only
   */
  adminOnly: (title, message, opts = {}) =>
    createNotification({
      title,
      message,
      type: "adminAlert",
      roleTargets: ["ADMIN"],
      ...opts,
    }),

  /**
   * PM + Admin
   */
  projectManagers: (title, message, opts = {}) =>
    createNotification({
      title,
      message,
      type: "projectUpdate",
      roleTargets: ["PM", "ADMIN"],
      ...opts,
    }),

  /**
   * Specific Developer
   */
  developer: (userId, title, message, opts = {}) =>
    createNotification({
      title,
      message,
      type: "taskAssigned",
      targetUserIds: [userId],
      ...opts,
    }),

  /**
   * QA Team
   */
  qaTeam: (title, message, opts = {}) =>
    createNotification({
      title,
      message,
      type: "qaAlert",
      roleTargets: ["QA"],
      ...opts,
    }),

  /**
   * Business Users
   */
  businessUsers: (title, message, opts = {}) =>
    createNotification({
      title,
      message,
      type: "milestoneUpdate",
      roleTargets: ["BUSINESS_USER"],
      ...opts,
    }),
};

export default createNotification;
