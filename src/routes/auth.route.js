import express from "express";
import {
  register,
  login,
  getUserStatus,
  getPendingUsers,
  approveUser,
  rejectUser,
  azureAuth,
  azureCallback,
  getMicrosoftLoginLogs,
  getMicrosoftLoginErrors,
  getRejectedUsers,
  getEditedUsers,
  reApproveUser,
  updateUser,
} from "../controllers/authController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/status/:email", getUserStatus);

// Admin approval endpoints
router.get("/pending-users", protect, allowRoles("ADMIN"), getPendingUsers);
router.put("/:id/approve", protect, allowRoles("ADMIN"), approveUser);
router.put("/:id/reject", protect, allowRoles("ADMIN"), rejectUser);
router.put("/:id/update", protect, allowRoles("ADMIN"), updateUser);
router.get("/rejected-users", protect, allowRoles("ADMIN"), getRejectedUsers);
router.get("/edited-users", protect, allowRoles("ADMIN"), getEditedUsers);
router.put("/:id/re-approve", protect, allowRoles("ADMIN"), reApproveUser);

// Microsoft Login Logs APIs (Admin only)
router.get(
  "/microsoft-login-logs",
  protect,
  allowRoles("ADMIN"),
  getMicrosoftLoginLogs,
);
router.get(
  "/microsoft-login-errors",
  protect,
  allowRoles("ADMIN"),
  getMicrosoftLoginErrors,
);

// Microsoft Azure AD OAuth Routes
router.get("/azure", azureAuth);
router.get("/azure/callback", azureCallback);

export default router;
