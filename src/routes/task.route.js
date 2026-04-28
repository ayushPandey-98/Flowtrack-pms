import express from "express";
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  addComment,
  importTasks,
} from "../controllers/taskController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// POST - Create task (ADMIN, PM, DEVELOPER, QA)
router.post("/", protect, allowRoles("ADMIN", "PM", "DEVELOPER", "QA"), createTask);

// GET - Get all tasks (with RBAC filtering)
router.get("/", protect, getTasks);

// GET - Get task by ID
router.get("/:id", protect, getTaskById);

// PUT - Update task
router.put("/:id", protect, updateTask);

// Comments routes
router.route("/:id/comments")
  .get(protect, getTaskById)
  .post(protect, addComment);

// POST - Import tasks (ADMIN, PM)
router.post("/import", protect, allowRoles("ADMIN", "PM"), importTasks);

// DELETE - Delete task (ADMIN, PM, task creator)
router.delete("/:id", protect, deleteTask);

export default router;
