import express from "express";
import {
  createSprint,
  getSprints,
  getSprintById,
  updateSprint,
  deleteSprint,
  getSprintComments,
  addSprintComment
} from "../controllers/sprintController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// All sprint routes require authentication
router.use(protect);

// CREATE SPRINT - Only Admin and PM
router.post("/", allowRoles("ADMIN", "PM"), createSprint);

// GET ALL SPRINTS - All authenticated users
router.get("/", getSprints);

// GET SPRINT BY ID - All authenticated users
router.get("/:id", getSprintById);

// UPDATE SPRINT - Only Admin and PM
router.put("/:id", allowRoles("ADMIN", "PM"), updateSprint);

// DELETE SPRINT - Only Admin and PM
router.delete("/:id", allowRoles("ADMIN", "PM"), deleteSprint);

// COMMENTS - All authenticated users
router.route("/:id/comments")
  .get(getSprintComments)
  .post(addSprintComment);


export default router;
