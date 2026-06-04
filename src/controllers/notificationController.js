import Notification from "../models/notificationModel.js";

/**
 * Notifications are stored per target user. Keep every read/delete/count query
 * scoped to the current user's own notification documents so another user's
 * project/role notification cannot reappear or be modified.
 */
const buildUserNotificationFilter = (userId) => ({ userId });

// ================= GET USER NOTIFICATIONS =================
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 20,
      unreadOnly = "false",
      readOnly = "false",
    } = req.query;
    const skip = (page - 1) * limit;

    const baseFilter = buildUserNotificationFilter(userId);

    // Add unread filter if requested
    if (unreadOnly === "true") {
      baseFilter.isRead = false;
    } else if (readOnly === "true") {
      baseFilter.isRead = true;
    }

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

    const unreadFilter = { ...baseFilter, isRead: false };
    const unreadCount = await Notification.countDocuments(unreadFilter);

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

    const baseFilter = buildUserNotificationFilter(userId);

    if (all === "true") {
      // Mark all notifications visible to this user as read.
      await Notification.updateMany(
        { ...baseFilter, isRead: false },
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
      { _id: notificationId, ...baseFilter },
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
    const baseFilter = buildUserNotificationFilter(userId);

    const result = await Notification.deleteMany({
      ...baseFilter,
      isRead: false,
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

    const unreadFilter = {
      ...buildUserNotificationFilter(userId),
      isRead: false,
    };

    const unreadCount = await Notification.countDocuments(unreadFilter);

    res.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error("UNREAD COUNT ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};
