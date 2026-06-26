import express from "express";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";
import {
  createStory,
  getStoriesBySprint,
  getStoryById,
  updateStory,
  deleteStory,
  getSprintTotalStoryPoints,
  getStoryComments,
  addStoryComment,
} from "../controllers/storyController.js";

const router = express.Router();

router.use(protect);

// CRUD
router.post("/", allowRoles("ADMIN", "PM", "DEVELOPER", "QA"), createStory);
router.get("/", getStoriesBySprint); // requires sprintId query param
router.get("/total/:sprintId", getSprintTotalStoryPoints);
router.get("/:id", getStoryById);
// Allow QA to update stories as well (QA can create but should be able to update)
router.put("/:id", allowRoles("ADMIN", "PM", "QA", "DEVELOPER"), updateStory);
router.delete("/:id", allowRoles("ADMIN", "PM"), deleteStory);


// Story comments - All authenticated users in sprint project can comment/view
router.route("/:id/comments").get(getStoryComments).post(addStoryComment);

export default router;
