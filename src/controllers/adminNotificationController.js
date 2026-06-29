import Notification from "../models/notificationModel.js";


const normalizeBooleanQuery = (val) => {
  if (val === undefined || val === null) return null;
  const s = String(val).toLowerCase();
  if (s === "true" || s === "1") return true;
  if (s === "false" || s === "0") return false;
  return null;
};


export const getAdminNotifications = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      employeeId,
      performedById,
      projectId,
      unreadOnly = "false",
      readOnly = "false",
      q,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, parseInt(limit));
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
        .skip(skip),
      Notification.countDocuments(filter),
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

export const getAdminUnreadCount = async (req, res) => {
  try {
    const {
      employeeId,
      performedById,
      projectId,
    } = req.query;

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



