import express from "express";
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  addComment,
  searchTasksGlobal,
  getTaskSummary,
  qaAssignTester,
  getQaTasks,
} from "../controllers/taskController.js";
import { exportTasksExcel } from "../controllers/task/exportTaskController.js";
import { importTasks } from "../controllers/task/importTaskController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// POST - Create task (ADMIN, PM, DEVELOPER, QA)
router.post(
  "/",
  protect,
  allowRoles("ADMIN", "PM", "DEVELOPER", "QA"),
  createTask,
);

// GET - Get all tasks (with RBAC filtering)
router.get("/", protect, getTasks);

// GET - Global search (ADMIN/PM global filters, other roles restricted by access)
router.get("/search/global", protect, searchTasksGlobal);

// GET - Task summary with optional filter/search context
router.get("/summary", protect, getTaskSummary);

// GET - Export tasks as Excel (ADMIN/PM)
router.get("/export", protect, allowRoles("ADMIN", "PM"), exportTasksExcel);

// POST - Assign QA tester + move task to QA_TESTING
router.post(
  "/:id/qa-assign",
  protect,
  // Allow both ADMIN/PM and DEVELOPER to assign QA tester + move task to QA Testing
  // (Backend controller also validates the requestor where needed.)
  allowRoles("ADMIN", "PM", "DEVELOPER"),
  qaAssignTester,
);

// GET - QA dashboard tasks (QA users only)
router.get("/qa", protect, allowRoles("QA"), getQaTasks);

// GET - Get task by ID
router.get("/:id", protect, getTaskById);

// PUT - Update task
router.put("/:id", protect, updateTask);

// Comments routes
router
  .route("/:id/comments")
  .get(protect, getTaskById)
  .post(protect, addComment);

// POST - Import tasks (ADMIN, PM)
router.post("/import", protect, allowRoles("ADMIN", "PM"), importTasks);

// DELETE - Delete task (ADMIN, PM, task creator)
router.delete("/:id", protect, deleteTask);

export default router;
