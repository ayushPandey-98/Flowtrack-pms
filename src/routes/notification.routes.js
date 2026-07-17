import express from "express";
import {
  getNotifications,
  markAsRead,
  clearAll,
  getUnreadCount,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authmiddleware.js";
import {
  getAdminNotifications,
  getAdminUnreadCount,
  getAdminSidebarTabCounts,
  markAdminSidebarTabRead,
} from "../controllers/adminNotificationController.js";

import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/notifications - Get user notifications (paginated)
router.get("/", getNotifications);

// GET /api/notifications/unread-count - Get unread notification count (for badge)
router.get("/unread-count", getUnreadCount);

// POST /api/notifications/read - Mark notification(s) as read
router.post("/read", markAsRead);

// DELETE /api/notifications/clear - Clear all unread notifications
router.delete("/clear", clearAll);

// ================= Admin Notifications =================
// GET /api/notifications/admin - admin paginated notifications with filters
router.get(
  "/admin",
  allowRoles("ADMIN"),
  getAdminNotifications,
);

// GET /api/notifications/admin/unread-count - admin unread count with filters
router.get(
  "/admin/unread-count",
  allowRoles("ADMIN"),
  getAdminUnreadCount,
);

// GET /api/notifications/admin/tabs-counts - admin sidebar tab-wise unread counts
router.get(
  "/admin/tabs-counts",
  allowRoles("ADMIN", "PM", "DEVELOPER", "QA"),
  getAdminSidebarTabCounts,
);

// POST /api/notifications/admin/mark-tab-read - mark tab unread notifications as read
router.post(
  "/admin/mark-tab-read",
  allowRoles("ADMIN", "PM", "DEVELOPER", "QA"),
  markAdminSidebarTabRead,
);

export default router;


