import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";
import getNotificationTargets from "./notificationTargets.js";

/**
 * =====================================================
 * Universal Notification Creator
 * =====================================================
 * Supports:
 * ✅ Specific users
 * ✅ Role based users
 * ✅ Project scoped users
 * ✅ Real-time Socket.IO push
 */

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
    } = options;

    // =====================================================
    // Validation
    // =====================================================
    if (!title || !message || !type) {
      throw new Error(
        "Missing required fields: title, message, type"
      );
    }

    if (
      (!Array.isArray(targetUserIds) ||
        targetUserIds.length === 0) &&
      (!Array.isArray(roleTargets) ||
        roleTargets.length === 0)
    ) {
      throw new Error(
        "Either targetUserIds or roleTargets required"
      );
    }

    const userRolesMap = new Map();

    // =====================================================
    // Specific Users
    // =====================================================
    if (
      Array.isArray(targetUserIds) &&
      targetUserIds.length > 0
    ) {
      const users = await User.find({
        _id: { $in: targetUserIds },
        approvalStatus: "Approved",
      }).select("_id role");

      userIds = users.map((u) => u._id);

      users.forEach((user) => {
        userRolesMap.set(user._id.toString(), [user.role]);
      });

      console.log(
        `🎯 Specific targets → ${userIds.length} users`
      );
    }

    // =====================================================
    // Role Based Users
    // =====================================================
    else if (
      Array.isArray(roleTargets) &&
      roleTargets.length > 0
    ) {
      const users = await User.find({
        role: { $in: roleTargets },
        approvalStatus: "Approved",
      }).select("_id role");

      userIds = users.map((u) => u._id);

      users.forEach((user) => {
        userRolesMap.set(user._id.toString(), [user.role]);
      });

      console.log(
        `👥 Role targets (${roleTargets.join(
          ", "
        )}) → ${userIds.length} users`
      );
    }

    // =====================================================
    // No Users Found
    // =====================================================
    if (userIds.length === 0) {
      console.log("ℹ️ No notification users found");
      return;
    }

    // =====================================================
    // Prepare Notifications
    // =====================================================
    const notifications = userIds.map((userId) => ({
      userId,
      title,
      message,
      type,
      activityType,

      roleTargets:
        userRolesMap.get(userId.toString()) || ["USER"],

      taskId,
      projectId,
      sprintId,
      bugId,

      performedBy,

      metadata: {
        ...metadata,
        generatedAt: new Date(),
      },

      isRead: false,
    }));

    // =====================================================
    // Save Notifications
    // =====================================================
    await Notification.insertMany(notifications, {
      ordered: false,
    });

    // =====================================================
    // Real-time Push
    // =====================================================
    if (global.io) {
      notifications.forEach((notification) => {
        global.io
          .to(`user_${notification.userId.toString()}`)
          .emit("newNotification", notification);
      });

      console.log(
        `🚀 Real-time pushed ${notifications.length}`
      );
    }

    console.log(
      `🔔 Created ${notifications.length} notifications`
    );
  } catch (error) {
    console.error(
      "❌ Notification creation failed:",
      error.message
    );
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
  eventType = "general"
) => {
  return await getNotificationTargets(
    projectId,
    taskId,
    eventType
  );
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
  projectManagers: (
    title,
    message,
    opts = {}
  ) =>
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
  developer: (
    userId,
    title,
    message,
    opts = {}
  ) =>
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
  businessUsers: (
    title,
    message,
    opts = {}
  ) =>
    createNotification({
      title,
      message,
      type: "milestoneUpdate",
      roleTargets: ["BUSINESS_USER"],
      ...opts,
    }),
};

export default createNotification;