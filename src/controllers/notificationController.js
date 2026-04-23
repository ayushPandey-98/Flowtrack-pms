import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";

// ================= GET USER NOTIFICATIONS =================
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const { page = 1, limit = 20, unreadOnly = "false" } = req.query;
    const skip = (page - 1) * limit;

    // ✅ SIMPLIFIED FILTERS - Fix persistence issue
    let filters = [
      // PRIMARY: Direct userId match (targeted notifications)
      { userId },
      
      // FALLBACK: Role-based (legacy notifications)
      { roleTargets: { $in: [userRole] } }
    ];
    
    const baseFilter = { 
      $or: filters,
      ...(unreadOnly === "true" ? { isRead: false } : {})
    };

    // console.log(`🔍 [${userRole}] Using baseFilter:`, JSON.stringify(baseFilter, null, 2));

    const notifications = await Notification.find(baseFilter)
      .populate("userId", "name email role")
      .populate("taskId", "title status assignees projectId")
      .populate("projectId", "name status")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip(skip * 1);

    const totalCount = await Notification.countDocuments(baseFilter);
    
    // Calculate unreadCount consistently
    const unreadFilter = { 
      $or: [{ userId }, { roleTargets: { $in: [userRole] } }],
      isRead: false 
    };
    const unreadCount = await Notification.countDocuments(unreadFilter);
    
    // console.log(`📊 [${userRole}] Unread count: ${unreadCount}`);
    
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

    const unreadFilter = { 
      $or: [{ userId }, { roleTargets: { $in: [userRole] } }],
      isRead: false 
    };
    
    const unreadCount = await Notification.countDocuments(unreadFilter);
    
    // console.log(`📊 [${userRole}] Unread badge: ${unreadCount} | Filter:`, unreadFilter);
    
    res.json({
      success: true,
      unreadCount,
      debugFilter: unreadFilter
    });
  } catch (error) {
    console.error("UNREAD COUNT ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};
