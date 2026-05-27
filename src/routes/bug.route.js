import express from "express";
import { createBug, getBugs, updateBug, deleteBug } from "../controllers/bugController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// POST /api/bugs - Create bug (QA, DEV, PM, ADMIN)
router.post(
  "/",
  protect,
  allowRoles("QA", "DEVELOPER", "PM", "ADMIN"),
  createBug,
);

// GET /api/bugs - Get bugs (RBAC filtered)
router.get("/", protect, getBugs);

// PUT /api/bugs/:id - Update bug status
router.put("/:id", protect, updateBug);

// DELETE /api/bugs/:id - Delete bug (ADMIN any, PM assigned/created projects)
router.delete(
  "/:id",
  protect,
  allowRoles("ADMIN", "PM"),
  deleteBug,
);

export default router;
