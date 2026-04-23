import express from "express";
import {
  getNotifications,
  markAsRead,
  clearAll,
  getUnreadCount,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authmiddleware.js";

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

export default router;
