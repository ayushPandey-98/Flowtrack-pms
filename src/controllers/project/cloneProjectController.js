import mongoose from "mongoose";
import Project from "../../models/projectModel.js";
import Task from "../../models/taskModel.js";
import Sprint from "../../models/sprintModel.js";

const sanitizeClonedSprint = (sprint, newProjectId) => ({
  name: sprint.name,
  goal: sprint.goal,
  status: sprint.status,
  startDate: sprint.startDate,
  endDate: sprint.endDate,
  projectId: newProjectId,
  createdBy: sprint.createdBy,
});

const sanitizeClonedTask = (task, newProjectId) => ({
  title: task.title,
  description: task.description,
  status: "TODO",
  priority: task.priority,
  type: task.type,
  projectId: newProjectId,
  sprintId: task.sprintId || null,
  assignees: task.assignees || [],
  dueDate: task.dueDate || null,
  estimatedHours: task.estimatedHours || null,
  storyPoints: task.storyPoints || null,
  tags: task.tags || [],
  attachments: task.attachments || [],
  comments: task.comments || [],
  checklist: task.checklist || [],
  createdBy: task.createdBy,
  assignedAt: new Date(),
});

const isPMOrAdmin = (user) => user.role === "PM" || user.role === "ADMIN";

export const cloneProject = async (req, res) => {
  const { id: sourceProjectId } = req.params;
  const {
    name: newName,
    startDate,
    endDate,
    copySprints = true,
    copyTasks = true,
    copyMembers = true,
  } = req.body;

  try {
    if (!isPMOrAdmin(req.user) && req.user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Only Admins and Project Managers can clone projects",
      });
    }

    if (!newName?.trim()) {
      return res.status(400).json({ message: "New project name is required" });
    }

    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      return res
        .status(400)
        .json({ message: "End date must be after start date" });
    }

    const sourceProject = await Project.findById(sourceProjectId)
      .populate("projectLead", "name role")
      .populate("teamMembers", "name role");

    if (!sourceProject) {
      return res.status(404).json({ message: "Source project not found" });
    }

    const isAuthorized =
      req.user.role === "ADMIN" ||
      req.user.id.toString() === sourceProject.createdBy.toString() ||
      req.user.id.toString() === sourceProject.projectLead?._id?.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        message: "Not authorized to clone this project",
      });
    }

    const clonedProject = await Project.create({
      name: newName.trim(),
      description: sourceProject.description,
      status: "Planning",
      priority: sourceProject.priority,
      startDate: startDate ? new Date(startDate) : sourceProject.startDate,
      endDate: endDate ? new Date(endDate) : sourceProject.endDate,
      projectLead: copyMembers ? sourceProject.projectLead?._id : null,
      teamMembers: copyMembers
        ? sourceProject.teamMembers.map((m) => m._id)
        : [],
      createdBy: req.user.id,
    });

    const clonedCounts = { sprints: 0, tasks: 0 };

    let sprintIdMap = new Map();

    if (copySprints) {
      const sourceSprints = await Sprint.find({ projectId: sourceProjectId });

      if (sourceSprints.length > 0) {
        const preparedSprints = sourceSprints.map((sprint) => {
          const newId = new mongoose.Types.ObjectId();
          sprintIdMap.set(sprint._id.toString(), newId);

          return {
            _id: newId,
            ...sanitizeClonedSprint(sprint, clonedProject._id),
          };
        });

        await Sprint.insertMany(preparedSprints);
        clonedCounts.sprints = preparedSprints.length;
      }
    }

    if (copyTasks) {
      const sourceTasks = await Task.find({ projectId: sourceProjectId });

      if (sourceTasks.length > 0) {
        const preparedTasks = sourceTasks.map((task) => ({
          _id: new mongoose.Types.ObjectId(),
          ...sanitizeClonedTask(task, clonedProject._id),
          sprintId:
            copySprints && task.sprintId
              ? sprintIdMap.get(task.sprintId.toString()) || null
              : null,
        }));

        await Task.insertMany(preparedTasks);
        clonedCounts.tasks = preparedTasks.length;
      }
    }

    await clonedProject.populate([
      { path: "projectLead", select: "name email role" },
      { path: "teamMembers", select: "name email role" },
    ]);

    res.status(201).json({
      message: "Project cloned successfully",
      project: clonedProject,
      clonedCounts,
    });
  } catch (error) {
    console.error("CLONE PROJECT ERROR:", error);
    res.status(500).json({ error: error.message });
  }
};
