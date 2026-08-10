import Notification from "../models/notificationModel.js";

const normalizeBooleanQuery = (val) => {
  if (val === undefined || val === null) return null;
  const s = String(val).toLowerCase();
  if (s === "true" || s === "1") return true;
  if (s === "false" || s === "0") return false;
  return null;
};

// ===================== Existing: paginated admin notifications =====================
export const getAdminNotifications = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      tab = "all",
      employeeId,
      performedById,
      projectId,
      unreadOnly = "false",
      readOnly = "false",
      q,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    const unreadBool = normalizeBooleanQuery(unreadOnly);
    const readBool = normalizeBooleanQuery(readOnly);

    if (unreadBool === true) filter.isRead = false;
    else if (readBool === true) filter.isRead = true;

    if (employeeId) filter.userId = employeeId;
    if (performedById) filter.performedBy = performedById;
    if (projectId) filter.projectId = projectId;

    if (q && String(q).trim()) {
      const qq = String(q).trim();
      filter.$or = [
        { title: { $regex: qq, $options: "i" } },
        { message: { $regex: qq, $options: "i" } },
        { type: { $regex: qq, $options: "i" } },
      ];
    }

    const [data, total] = await Promise.all([
      Notification.find(filter)
        .populate("userId", "name email role")
        .populate("performedBy", "name email role")
        .populate("projectId", "name status")
        .populate("taskId", "title status assignees projectId")
        .populate("sprintId", "name status")
        .populate("bugId", "title status")
        .sort({ createdAt: -1 })
        .limit(limitNum)
        .skip(skip)
        .lean(),
      Object.keys(filter).length === 0
        ? Notification.estimatedDocumentCount()
        : Notification.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error("GET ADMIN NOTIFICATIONS ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ===================== Existing: admin unread count =====================
export const getAdminUnreadCount = async (req, res) => {
  try {
    const { employeeId, performedById, projectId } = req.query;

    const filter = { isRead: false };
    if (employeeId) filter.userId = employeeId;
    if (performedById) filter.performedBy = performedById;
    if (projectId) filter.projectId = projectId;

    const unreadCount = await Notification.countDocuments(filter);

    res.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error("GET ADMIN UNREAD COUNT ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ===================== NEW: admin sidebar tab-wise unread counts =====================
// Tab-wise counts used in AdminDashboard sidebar:
// - dashboard: (not used)
// - projects: unread notifications related to project activities
// - tasks: unread notifications related to task activities
// - sprints: unread notifications related to sprint activities
// - notifications: overall unread notifications
export const getAdminSidebarTabCounts = async (req, res) => {
  try {
    const { employeeId, performedById, projectId } = req.query;

    const base = { isRead: false, userId: req.user.id };
    if (employeeId) base.userId = employeeId;
    if (performedById) base.performedBy = performedById;
    if (projectId) base.projectId = projectId;

    const projectTypes = [
      "projectCreated",
      "projectUpdated",
      "projectDeleted",
      "projectAssigned",
    ];
    const taskTypes = [
      "taskCreated",
      "taskUpdated",
      "taskDeleted",
      "taskAssigned",
      "taskStatusChanged",
      "taskDeadlineUpdated",
      "taskCommentAdded",
    ];
    const sprintTypes = [
      "sprintCreated",
      "sprintUpdated",
      "sprintDeleted",
      "storyCreated",
      "storyUpdated",
      "storyDeleted",
    ];
    const bugTypes = [
      "bugCreated",
      "bugUpdated",
      "bugDeleted",
      "bugStatusChanged",
    ];

    // Calculate every badge in one indexed MongoDB scan.
    const [counts = {}] = await Notification.aggregate([
      { $match: base },
      {
        $group: {
          _id: null,
          notifications: { $sum: 1 },
          projects: {
            $sum: { $cond: [{ $in: ["$type", projectTypes] }, 1, 0] },
          },
          tasks: { $sum: { $cond: [{ $in: ["$type", taskTypes] }, 1, 0] } },
          sprints: { $sum: { $cond: [{ $in: ["$type", sprintTypes] }, 1, 0] } },
          bugs: { $sum: { $cond: [{ $in: ["$type", bugTypes] }, 1, 0] } },
        },
      },
      { $project: { _id: 0 } },
    ]);

    const {
      projects = 0,
      tasks = 0,
      sprints = 0,
      bugs = 0,
      notifications = 0,
    } = counts;
    res.json({
      success: true,
      tabs: {
        projects,
        tasks,
        sprints,
        bugs,
        notifications,
      },
    });
  } catch (error) {
    console.error("GET ADMIN SIDEBAR TAB COUNTS ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};

// ===================== NEW: mark admin tab read =====================
// When admin opens a tab, we mark the corresponding unread notifications as read
// so sidebar badge count decreases immediately.
export const markAdminSidebarTabRead = async (req, res) => {
  try {
    const {
      employeeId,
      performedById,
      projectId,
      tab = "notifications",
    } = req.body || {};

    // Base filter (only unread notifications)
    const filter = {
      isRead: false,
      userId: req.user.id,
    };

    if (employeeId) filter.userId = employeeId;
    if (performedById) filter.performedBy = performedById;
    if (projectId) filter.projectId = projectId;

    // Notification category mapping
    const tabFilters = {
      projects: /^project/i,
      tasks: /^task/i,
      sprints: /^sprint/i,
      bugs: /^bug/i,
      users: /^user/i,
      reports: /^report/i,
    };

    // Apply category filter
    if (tab !== "notifications" && tab !== "all") {
      const regex = tabFilters[tab];

      if (!regex) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification tab.",
        });
      }

      filter.type = regex;
    }

    const result = await Notification.updateMany(filter, {
      $set: {
        isRead: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: `${tab} notifications marked as read.`,
      updatedCount: result.modifiedCount || 0,
    });
  } catch (error) {
    console.error("MARK ADMIN TAB READ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark notifications as read.",
      error: error.message,
    });
  }
};
