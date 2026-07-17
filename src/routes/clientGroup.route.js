import express from "express";
import {
  createClientGroup,
  deleteClientGroup,
  getClientGroups,
  updateClientGroup,
} from "../controllers/clientGroupController.js";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

const router = express.Router();

router.use(protect, allowRoles("ADMIN"));
router.get("/", getClientGroups);
router.post("/", createClientGroup);
router.put("/:id", updateClientGroup);
router.delete("/:id", deleteClientGroup);

export default router;
