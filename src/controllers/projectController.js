import mongoose from "mongoose";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";
import Sprint from "../models/sprintModel.js";
import User from "../models/userModel.js";
import createNotification from "../utils/createNotification.js";
import getNotificationTargets from "../utils/notificationTargets.js";
/* -------------------------------------------------------------------------- */
/*                                HELPER METHODS                              */
/* -------------------------------------------------------------------------- */

const isPMOrAdmin = (user) => user.role === "PM" || user.role === "ADMIN";

const buildUniqueTargetUserIds = async ({
  projectId,
  type,
  extraUserIds = [],
}) => {
  const autoTargets = await getNotificationTargets(projectId, null, type);

  return [
    ...new Set([...autoTargets.map(String), ...extraUserIds.map(String)]),
  ];
};

const canManageProject = (user, project) => {
  return (
    user.role === "ADMIN" ||
    user.id.toString() === project.createdBy?.toString() ||
    user.id.toString() === project.projectLead?.toString() ||
    user.id.toString() === project.projectLead?._id?.toString()
  );
};

const canAccessProjectDirectly = (user, project) => {
  const isAdmin = user.role === "ADMIN";

  const isLeadOrCreator =
    user.id.toString() === project.createdBy?.toString() ||
    user.id.toString() === project.projectLead?.toString() ||
    user.id.toString() === project.projectLead?._id?.toString();

  const isTeamMember = project.teamMembers?.some(
    (member) =>
      member?.toString?.() === user.id.toString() ||
      member?._id?.toString() === user.id.toString(),
  );

  return isAdmin || isLeadOrCreator || isTeamMember;
};

const canPMAccessProject = (user, project) => {
  // PMs can access projects if they are: creator, lead, or team member
  const isLeadOrCreator =
    user.id.toString() === project.createdBy?.toString() ||
    user.id.toString() === project.projectLead?.toString() ||
    user.id.toString() === project.projectLead?._id?.toString();

  const isTeamMember = project.teamMembers?.some(
    (member) =>
      member?.toString?.() === user.id.toString() ||
      member?._id?.toString() === user.id.toString(),
  );

  return isLeadOrCreator || isTeamMember;
};

const hasProjectAssignedTasks = async (projectId, userId) => {
  const task = await Task.exists({
    projectId,
    assignees: userId,
  });

  return !!task;
};

const getProjectWithBasicPopulate = (projectId) =>
  Project.findById(projectId)
    .populate("projectLead", "name email role")
    .populate("teamMembers", "name email role");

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

/* -------------------------------------------------------------------------- */
/*                               CREATE PROJECT                               */
/* -------------------------------------------------------------------------- */

export const createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      status,
      priority,
      startDate,
      endDate,
      projectLead,
      teamMembers,
    } = req.body;

    if (!isPMOrAdmin(req.user)) {
      return res.status(403).json({
        message: "Only Project Managers and Admins can create projects",
      });
    }

    if (!name || !description) {
      return res.status(400).json({
        message: "Name and description are required",
      });
    }

    const project = await Project.create({
      name,
      description,
      status: status || "Planning",
      priority: priority || "Medium",
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      projectLead: projectLead || null,
      teamMembers: teamMembers || [],
      createdBy: req.user.id,
    });

    const targetUserIds = await buildUniqueTargetUserIds({
      projectId: project._id,
      type: "projectCreated",
      extraUserIds: [
        req.user.id,
        ...(teamMembers || []),
        ...(projectLead ? [projectLead] : []),
      ],
    });

    await createNotification({
      title: `New Project Created: ${project.name}`,
      message: `${req.user.name} created project "${project.name}"`,
      type: "projectCreated",
      activityType: "create",
      targetUserIds,
      projectId: project._id,
      performedBy: req.user.id,
      metadata: {
        status: project.status,
        priority: project.priority,
        creatorRole: req.user.role,
      },
    });

    res.status(201).json({
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    console.log("PROJECT ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                              GET PROJECT BY ID                             */
/* -------------------------------------------------------------------------- */

export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await getProjectWithBasicPopulate(id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Authorization check based on user role
    let isAuthorized = false;

    if (req.user.role === "ADMIN") {
      // Admins can access any project
      isAuthorized = true;
    } else if (req.user.role === "PM") {
      // PMs can access projects they lead, created, or are team members of
      isAuthorized = canPMAccessProject(req.user, project);
    } else {
      // Other roles (Developer, QA, Business User) can access if they are team members
      isAuthorized = canAccessProjectDirectly(req.user, project);

      // Also check if they have assigned tasks in this project
      if (!isAuthorized) {
        isAuthorized = await hasProjectAssignedTasks(id, req.user.id);
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        message:
          "Access denied. You must be project lead, creator, or have assigned tasks.",
      });
    }

    const sprints = await Sprint.find({ projectId: id })
      .populate("createdBy", "name email role")
      .sort({ startDate: 1 });

    const tasks = await Task.find({ projectId: id })
      .populate("assignees", "name role")
      .populate("projectId", "name");

    res.json({
      ...project.toObject(),
      sprints,
      tasks,
    });
  } catch (error) {
    console.error("GET PROJECT BY ID ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                           GET PROJECT EMPLOYEES                            */
/* -------------------------------------------------------------------------- */

export const getProjectEmployees = async (req, res) => {
  try {
    const { projectId } = req.params;

    // Debug: identify why 403 is happening for /:projectId/employees
    console.log("[getProjectEmployees] req.params.projectId:", projectId);
    console.log("[getProjectEmployees] req.user:", {
      id: req.user?.id,
      role: req.user?.role,
      raw: req.user,
    });

    const userRole = req.user?.role?.toString?.().trim?.().toUpperCase?.();
    const normalizedUser = {
      ...req.user,
      role: userRole,
    };

    if (
      !(
        normalizedUser.role === "PM" ||
        normalizedUser.role === "ADMIN" ||
        normalizedUser.role === "DEVELOPER" ||
        normalizedUser.role === "QA"
      )
    ) {
      console.log(
        "[getProjectEmployees] Role rejected (normalized):",
        normalizedUser.role,
      );
      return res.status(403).json({ message: "Access denied" });
    }



    const project = await Project.findById(projectId).populate(
      "teamMembers",
      "name email role",
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // PMs can only access employees from projects they are associated with
    const roleForPMCheck = req.user?.role?.toString?.().trim?.().toUpperCase?.();

    if (roleForPMCheck === "PM" && !canPMAccessProject(req.user, project)) {
      return res.status(403).json({
        message: "Access denied. You are not assigned to this project.",
      });
    }


    // Include PMs if they are connected to the project as either:
    // - team member (project.teamMembers)
    // - project lead (project.projectLead)
    // Always exclude ADMIN users from the assign dropdown.
    const employees = project.teamMembers
      .filter((member) => member.role !== "ADMIN")
      .concat(
        project.projectLead &&
          !project.teamMembers.some(
            (m) => m._id?.toString() === project.projectLead?._id?.toString(),
          )
          ? [project.projectLead]
          : [],
      )
      // De-dupe by _id
      .filter(
        (m, idx, arr) =>
          idx ===
          arr.findIndex(
            (x) => x._id?.toString() === m._id?.toString(),
          ),
      );

    res.json({

      message: "Project employees fetched successfully",
      data: employees,
    });
  } catch (error) {
    console.error("GET PROJECT EMPLOYEES ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                               UPDATE PROJECT                               */
/* -------------------------------------------------------------------------- */

export const updateProject = async (req, res) => {
  try {
    const projectId = req.params.id;
    const updateData = req.body;

    if (!isPMOrAdmin(req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    if (!canManageProject(req.user, project)) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this project" });
    }

    if (updateData.name) project.name = updateData.name;
    if (updateData.description !== undefined)
      project.description = updateData.description;
    if (updateData.status) project.status = updateData.status;
    if (updateData.priority) project.priority = updateData.priority;
    if (updateData.startDate)
      project.startDate = new Date(updateData.startDate);
    if (updateData.endDate) project.endDate = new Date(updateData.endDate);
    if (updateData.projectLead) project.projectLead = updateData.projectLead;
    if (updateData.teamMembers) project.teamMembers = updateData.teamMembers;

    await project.save();

    const targetUserIds = await buildUniqueTargetUserIds({
      projectId: project._id,
      type: "projectUpdated",
    });

    await createNotification({
      title: `Project Updated: ${project.name}`,
      message: `${req.user.name} updated project "${project.name}"`,
      type: "projectUpdated",
      activityType: "update",
      targetUserIds,
      projectId: project._id,
      performedBy: req.user.id,
      metadata: {
        updater: req.user.name,
        changes: Object.keys(updateData).join(", "),
        status: project.status,
        priority: project.priority,
      },
    });

    await project.populate([
      { path: "projectLead", select: "name email role" },
      { path: "teamMembers", select: "name email role" },
    ]);

    res.json({
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    console.error("PROJECT UPDATE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                              GET PROJECT SPRINTS                           */
/* -------------------------------------------------------------------------- */

export const getProjectSprints = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Authorization check based on user role
    let isAuthorized = false;

    if (req.user.role === "ADMIN") {
      // Admins can access sprints from any project
      isAuthorized = true;
    } else if (req.user.role === "PM") {
      // PMs can access sprints from projects they lead, created, or are team members of
      isAuthorized = canPMAccessProject(req.user, project);
    } else {
      // Other roles can access if they are team members or have assigned tasks
      isAuthorized = canAccessProjectDirectly(req.user, project);

      if (!isAuthorized) {
        isAuthorized = await hasProjectAssignedTasks(projectId, req.user.id);
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ message: "Access denied to this project" });
    }

    const sprints = await Sprint.find({ projectId })
      .populate("createdBy", "name email role")
      .sort({ startDate: 1 })
      .lean();

    res.json({
      message: "Project sprints fetched successfully",
      sprints,
      count: sprints.length,
    });
  } catch (error) {
    console.error("GET PROJECT SPRINTS ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                            UPDATE TEAM MEMBERS                             */
/* -------------------------------------------------------------------------- */

export const updateTeamMembers = async (req, res) => {
  try {
    const projectId = req.params.id;
    const { action, userId } = req.body;

    if (!isPMOrAdmin(req.user)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const project = await Project.findById(projectId).populate(
      "teamMembers",
      "name email role",
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    if (!canManageProject(req.user, project)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const alreadyMember = project.teamMembers.some(
      (member) => (member._id || member)?.toString() === userId,
    );

    if (action === "add") {
      if (!alreadyMember) {
        project.teamMembers.push(userId);
      }
    } else if (action === "remove") {
      project.teamMembers = project.teamMembers.filter(
        (member) => (member._id || member)?.toString() !== userId,
      );
    } else {
      return res.status(400).json({ message: "Invalid action" });
    }

    await project.save();
    await project.populate("teamMembers", "name email role");

    const targetUserIds = await buildUniqueTargetUserIds({
      projectId: project._id,
      type: "teamUpdate",
      extraUserIds: [userId],
    });

    await createNotification({
      title: `Team Update: ${project.name}`,
      message: `${req.user.name} ${action === "add" ? "added" : "removed"} ${user.name} ${action === "add" ? "to" : "from"} "${project.name}" team`,
      type: action === "add" ? "teamMemberAdded" : "teamMemberRemoved",
      activityType: action === "add" ? "assign" : "remove",
      targetUserIds,
      projectId: project._id,
      performedBy: req.user.id,
      metadata: {
        action,
        userId: userId.toString(),
        projectName: project.name,
        affectedUserRole: user.role,
      },
    });

    res.json({
      message: `${action === "add" ? "Added" : "Removed"} team member successfully`,
      project,
    });
  } catch (error) {
    console.error("TEAM MEMBERS UPDATE ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                                GET PROJECTS                                */
/* -------------------------------------------------------------------------- */

export const getProjects = async (req, res) => {
  try {
    let projects;

    if (req.user.role === "ADMIN") {
      projects = await Project.find()
        .populate("projectLead", "name email role")
        .populate("teamMembers", "name email role");
    } else if (req.user.role === "PM") {
      projects = await Project.find({
        $or: [
          { createdBy: req.user.id },
          { projectLead: req.user.id },
          { teamMembers: req.user.id },
        ],
      })
        .populate("projectLead", "name role")
        .populate("teamMembers", "name role");
    } else {
      const [userTaskProjects, teamProjects] = await Promise.all([
        Task.distinct("projectId", { assignees: req.user.id }),
        Project.find({ teamMembers: req.user.id }).distinct("_id"),
      ]);

      const uniqueProjectIds = [
        ...new Set([...userTaskProjects, ...teamProjects]),
      ];

      projects = await Project.find({
        _id: { $in: uniqueProjectIds },
      })
        .populate("projectLead", "name role")
        .populate("teamMembers", "name role");
    }

    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                               DELETE PROJECT                               */
/* -------------------------------------------------------------------------- */

export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isPMOrAdmin(req.user) && req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Access denied" });
    }

    const project = await Project.findById(id)
      .populate("teamMembers", "_id")
      .populate("projectLead", "_id");

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const isAuthorized =
      req.user.role === "ADMIN" ||
      req.user.id.toString() === project.createdBy.toString();

    if (!isAuthorized) {
      return res
        .status(403)
        .json({ message: "Only creator or ADMIN can delete" });
    }

    try {
      const manualTargetUserIds = new Set([project.createdBy.toString()]);

      if (project.projectLead?._id) {
        manualTargetUserIds.add(project.projectLead._id.toString());
      }

      project.teamMembers.forEach((member) => {
        if (member?._id) {
          manualTargetUserIds.add(member._id.toString());
        }
      });

      const targetUserIds = await buildUniqueTargetUserIds({
        projectId: project._id,
        type: "projectDeleted",
        extraUserIds: [...manualTargetUserIds],
      });

      await createNotification({
        title: `Project Deleted: ${project.name}`,
        message: `${req.user.name} deleted project "${project.name}"`,
        type: "projectDeleted",
        activityType: "delete",
        targetUserIds,
        projectId: project._id,
        performedBy: req.user.id,
        metadata: { deletedBy: req.user.name, cascade: true },
      });
    } catch (notifError) {
      console.warn("Project delete notification failed:", notifError.message);
    }

    await Sprint.deleteMany({ projectId: id });
    await Task.deleteMany({ projectId: id });
    await Project.findByIdAndDelete(id);

    res.json({ message: "Project and associated data deleted successfully" });
  } catch (error) {
    console.error("DELETE PROJECT ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*                                CLONE PROJECT                               */
/* -------------------------------------------------------------------------- */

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
