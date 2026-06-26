import express from "express";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";
import {
  createUserIssue,
  listUserIssuesForAdmin,
} from "../controllers/userIssueController.js";

const router = express.Router();

// POST /api/user-issues - create user issue (authenticated users)
router.post("/", protect, createUserIssue);

// GET /api/user-issues - list submitted issues (ADMIN only)
router.get(
  "/",
  protect,
  allowRoles("ADMIN"),
  listUserIssuesForAdmin,
);

export default router;

