import mongoose from "mongoose";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";
import Sprint from "../models/sprintModel.js";
import User from "../models/userModel.js";
import createNotification from "../utils/createNotification.js";
import getNotificationTargets from "../utils/notificationTargets.js";
import { createReadUrl } from "../config/blobStorage.js";
/* -------------------------------------------------------------------------- */
/*                                HELPER METHODS                              */
/* -------------------------------------------------------------------------- */

const refreshProjectAttachmentUrls = (project) => {
  for (const attachment of project?.attachments || []) {
    if (!attachment.blobName) continue;
    try {
      attachment.fileUrl = createReadUrl(attachment.blobName);
    } catch (error) {
      // Invalid Azure configuration must not make project reads fail.
      // Preserve the stored URL; attachment operations report cloud failures.
      console.warn(
        `Unable to refresh attachment URL for ${attachment.blobName}:`,
        error.message,
      );
    }
  }
  return project;
};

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
  const userId = user?.id?.toString?.();

  // Admins can always manage
  if (user?.role === "ADMIN") return true;

  if (!userId) return false;

  const toIdString = (v) => {
    if (!v) return null;
    // ObjectId or string
    if (typeof v === "string") return v;
    if (typeof v?.toString === "function") return v.toString();
    return null;
  };

  const isCreator = toIdString(project?.createdBy) === userId;

  const projectLeadId =
    toIdString(project?.projectLead) || toIdString(project?.projectLead?._id);

  const isLead = projectLeadId === userId;

  // PM can manage if they are the project lead OR already in teamMembers.
  // teamMembers may contain ObjectIds OR populated user objects.
  const isTeamMember = (project?.teamMembers || []).some((member) => {
    const memberId = toIdString(member) || toIdString(member?._id);
    return memberId === userId;
  });

  return Boolean(isCreator || isLead || isTeamMember);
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
    .populate("teamMembers", "name email role")
    .lean();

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
      attachments,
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
      attachments: attachments || [],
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

    refreshProjectAttachmentUrls(project);
    res.json({
      ...project,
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

    const project = await Project.findById(projectId)
      .populate("projectLead", "name email role")
      .populate("teamMembers", "name email role")
    .lean();

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // PMs can only access employees from projects they are associated with
    const roleForPMCheck = req.user?.role
      ?.toString?.()
      .trim?.()
      .toUpperCase?.();

    if (roleForPMCheck === "PM" && !canPMAccessProject(req.user, project)) {
      return res.status(403).json({
        message: "Access denied. You are not assigned to this project.",
      });
    }

    // Include all users associated with the project (teamMembers + projectLead).
    // Treat ADMIN like an employee for task assignment so other admins can still see them in assignees.
    const employees = [...project.teamMembers, project.projectLead]
      .filter((member) => member)
      // De-dupe by _id
      .filter(
        (m, idx, arr) =>
          idx === arr.findIndex((x) => x._id?.toString() === m._id?.toString()),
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
    if (Array.isArray(updateData.attachments)) {
      project.attachments = updateData.attachments;
    }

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

    // PM team management rule (id-safe for ObjectId/string/populated):
    // - ADMIN: always
    // - PM: allowed if PM is creator OR projectLead OR already in teamMembers
    const pmId = req.user?.id?.toString?.();
    const pmIsCreator = pmId && project?.createdBy?.toString?.() === pmId;

    const pmIsLead =
      (pmId && project?.projectLead?.toString?.() === pmId) ||
      (pmId && project?.projectLead?._id?.toString?.() === pmId);

    const pmIsTeamMember = (project?.teamMembers || []).some((m) => {
      const mid = m?._id?.toString?.() || m?.toString?.();
      return pmId && mid === pmId;
    });

    const isAllowed =
      req.user?.role === "ADMIN" || pmIsCreator || pmIsLead || pmIsTeamMember;

    if (!isAllowed) {
      return res.status(403).json({
        message: "Not authorized",
        debug: {
          actor: { id: req.user?.id, role: req.user?.role },
          project: {
            id: project?._id,
            createdBy: project?.createdBy,
            projectLead: project?.projectLead,
            teamMembers: (project?.teamMembers || []).map((m) => m?._id || m),
          },
          requestedTo: userId,
          pmId,
          computed: { pmIsCreator, pmIsLead, pmIsTeamMember },
        },
      });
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
    const { q, status, priority } = req.query;

    const nameQuery = q?.toString?.().trim?.();
    const statusQuery = status?.toString?.().trim?.();
    const priorityQuery = priority?.toString?.().trim?.();

    let projects;

    // Base RBAC filter (keep existing access rules)
    const isAdmin = req.user.role === "ADMIN";
    const isPM = req.user.role === "PM";

    // Build a MongoDB filter that we can apply before populate
    const baseFilter = {};

    if (isPM) {
      baseFilter.$or = [
        { createdBy: req.user.id },
        { projectLead: req.user.id },
        { teamMembers: req.user.id },
      ];
    } else if (!isAdmin) {
      const [userTaskProjects, teamProjects] = await Promise.all([
        Task.distinct("projectId", { assignees: req.user.id }),
        Project.find({ teamMembers: req.user.id }).distinct("_id"),
      ]);

      const uniqueProjectIds = [
        ...new Set([...userTaskProjects, ...teamProjects]),
      ];

      baseFilter._id = {
        $in: uniqueProjectIds,
      };
    }

    const hasAnyFilter = Boolean(nameQuery || statusQuery || priorityQuery);

    // If any filter needs team lead text search, use aggregation (because teamLead is a populated field)
    if (hasAnyFilter) {
      const pipeline = [];

      // RBAC first
      if (Object.keys(baseFilter).length > 0) {
        pipeline.push({
          $match: baseFilter,
        });
      }

      // Apply direct filters
      if (statusQuery && statusQuery !== "ALL") {
        pipeline.push({ $match: { status: statusQuery } });
      }

      if (priorityQuery && priorityQuery !== "ALL") {
        pipeline.push({ $match: { priority: priorityQuery } });
      }

      const needsLeadLookup = Boolean(nameQuery);

      // If we need to search by lead, do a lookup first so we can match lead fields.
      if (needsLeadLookup) {
        pipeline.push(
          {
            $lookup: {
              from: "users",
              localField: "projectLead",
              foreignField: "_id",
              as: "projectLeadDoc",
            },
          },
          {
            $unwind: {
              path: "$projectLeadDoc",
              preserveNullAndEmptyArrays: true,
            },
          },
        );
      } else {
        // keep aggregation output structure consistent
        pipeline.push({ $addFields: { projectLeadDoc: null } });
      }

      // Apply nameQuery
      // UI passes q=... and placeholder says “Search project, team lead...”, so q should match both:
      // - project name
      // - project lead name/email
      if (nameQuery) {
        const regex = new RegExp(nameQuery, "i");
        pipeline.push({
          $match: {
            $or: [
              { name: { $regex: regex } },
              { "projectLeadDoc.name": { $regex: regex } },
              { "projectLeadDoc.email": { $regex: regex } },
            ],
          },
        });
      }

      // Apply leadQuery (if provided explicitly)

      // Populate teamMembers (for UI badges + lead display we keep the existing shape)
      pipeline.push(
        {
          $lookup: {
            from: "users",
            localField: "teamMembers",
            foreignField: "_id",
            as: "teamMembersDocs",
          },
        },
        {
          $project: {
            name: 1,
            description: 1,
            status: 1,
            priority: 1,
            startDate: 1,
            endDate: 1,
            projectLead: 1,
            teamMembers: 1,
            createdAt: 1,
            updatedAt: 1,
            attachments: 1,
            createdBy: 1,
            projectLeadDoc: 1,
            teamMembersDocs: 1,
          },
        },
      );

      projects = await Project.aggregate(pipeline);

      // Normalize aggregation result into the same structure used in frontend
      projects = projects.map((p) => {
        const leadObj = p.projectLeadDoc
          ? {
              _id: p.projectLeadDoc._id,
              name: p.projectLeadDoc.name,
              email: p.projectLeadDoc.email,
              role: p.projectLeadDoc.role,
            }
          : p.projectLeadDoc;

        const membersDocs = Array.isArray(p.teamMembersDocs)
          ? p.teamMembersDocs
          : [];
        const memberObjs = membersDocs.map((m) => ({
          _id: m._id,
          name: m.name,
          email: m.email,
          role: m.role,
        }));

        return {
          _id: p._id,
          name: p.name,
          description: p.description,
          status: p.status,
          priority: p.priority,
          startDate: p.startDate,
          endDate: p.endDate,
          attachments: p.attachments,
          createdBy: p.createdBy,
          projectLead: leadObj,
          teamMembers: memberObjs,
        };
      });

      return res.json(projects.map(refreshProjectAttachmentUrls));
    }

    // No filters: keep old logic (fastest)
    if (isAdmin) {
      projects = await Project.find()
        .populate("projectLead", "name email role")
        .populate("teamMembers", "name email role")
    .lean();
    } else if (isPM) {
      projects = await Project.find(baseFilter)
        .populate("projectLead", "name role")
        .populate("teamMembers", "name role")
        .lean();
    } else {
      projects = await Project.find(baseFilter)
        .populate("projectLead", "name role")
        .populate("teamMembers", "name role")
        .lean();
    }

    res.json(projects.map(refreshProjectAttachmentUrls));
  } catch (error) {
    console.error("========== PROJECT SEARCH ERROR ==========");
    console.error(error);
    console.error(error.stack);

    res.status(500).json({
      success: false,
      message: error.message,
    });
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
