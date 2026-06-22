import Notification from "../models/notificationModel.js";
import NotificationHistory from "../models/notificationHistoryModel.js";

/**
 * Archives notifications older than 5 days into NotificationHistory,
 * then deletes them from Notification.
 */
export const cleanupOldNotifications = async () => {
  try {
    const cutoff = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

    // Fetch old notifications first so we can archive them.
    const oldNotifications = await Notification.find({
      createdAt: { $lt: cutoff },
    }).lean();

    if (!oldNotifications || oldNotifications.length === 0) {
      return { archivedCount: 0, deletedCount: 0 };
    }

    // Insert into history (keep createdAt/isRead/etc via timestamps).
    // Disable strict insertion of _id if you don't want to preserve _id.
    // Here we preserve all fields including _id for traceability.
    await NotificationHistory.insertMany(oldNotifications, { ordered: false });

    const ids = oldNotifications.map((n) => n._id);
    const deletedResult = await Notification.deleteMany({
      _id: { $in: ids },
    });

    if (process.env.NODE_ENV !== "test") {
      console.log(
        `🗄️ Notification cleanup: archived ${oldNotifications.length} old notifications (cutoff: ${cutoff.toISOString()}) and deleted ${deletedResult.deletedCount}`,
      );
    }

    return {
      archivedCount: oldNotifications.length,
      deletedCount: deletedResult.deletedCount,
    };
  } catch (error) {
    console.error("❌ Notification cleanup failed:", error);
    throw error;
  }
};
