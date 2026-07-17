import express from "express";
import {
  createProject,
  getProjects,
  getProjectById,
  getProjectEmployees,
  updateProject,
  updateTeamMembers,
  getProjectSprints,
  deleteProject
} from "../controllers/projectController.js";
import { uploadProjectAttachments } from "../controllers/project/projectAttachmentsController.js";
import { projectAttachmentsUpload } from "../middleware/projectAttachmentsUpload.js";

import { cloneProject } from "../controllers/project/cloneProjectController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

// create project
router.post("/", protect, allowRoles("ADMIN", "PM"), createProject);

// get projects
router.get("/", protect, getProjects);

// search projects (filters)
router.get("/search", protect, getProjects);


// get project by id
router.get("/:id", protect, getProjectById);

// get project employees - for task assignment dropdown
router.get("/:projectId/employees", protect, allowRoles("ADMIN", "PM", "DEVELOPER", "QA"), getProjectEmployees);

// update project details
router.put("/:id", protect, allowRoles("ADMIN", "PM"), updateProject);

// get project sprints
router.get("/:id/sprints", protect, getProjectSprints);

// update team members
  router.patch("/:id/team-members", protect, allowRoles("ADMIN", "PM"), updateTeamMembers);

// project attachments upload (ADMIN/PM)
router.post(
  "/:id/attachments",
  protect,
  allowRoles("ADMIN", "PM"),
  projectAttachmentsUpload.array("files", 20),
  uploadProjectAttachments,
);


// clone project
router.post("/:id/clone", protect, allowRoles("ADMIN", "PM"), cloneProject);

// delete project
router.delete("/:id", protect, allowRoles("ADMIN", "PM"), deleteProject);

export default router;
