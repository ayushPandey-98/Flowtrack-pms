import Notification from "../models/notificationModel.js";

/**
 * Deletes notifications older than 7 days.
 * TTL index already handles this, but this is a safety fallback.
 */
export const cleanupOldNotifications = async () => {
  try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const result = await Notification.deleteMany({
      createdAt: { $lt: cutoff },
    });

    if (process.env.NODE_ENV !== "test") {
      console.log(
        `🧹 Notification cleanup: deleted ${result.deletedCount} old notifications (cutoff: ${cutoff.toISOString()})`,
      );
    }

    return result;
  } catch (error) {
    console.error("❌ Notification cleanup failed:", error);
    throw error;
  }
};

