import Sprint from "../models/sprintModel.js";
import Project from "../models/projectModel.js";


// CREATE SPRINT (Only Admin and Project Manager)
export const createSprint = async (req, res) => {
  try {
    const { name, projectId, startDate, endDate, goal } = req.body;

    // 🔐 RBAC - Only Admin and Project Manager can create sprints
    if (!["ADMIN", "PM"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only Admin and Project Managers can create sprints.",
      });
    }

    // ✅ Validation
    if (!name || !projectId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Name, projectId, startDate, and endDate are required fields",
      });
    }

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // 📅 Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: "End date must be after start date",
      });
    }

    // Project timeline validation - cannot backdate before project start
    if (project.startDate && start < project.startDate) {
      return res.status(400).json({
        success: false,
        message: `Sprint start date cannot be before project start date (${project.startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })})`
      });
    }

    // Create sprint
    const sprint = await Sprint.create({
      name,
      projectId,
      startDate: start,
      endDate: end,
      goal: goal || "",
      createdBy: req.user.id,
    });

    // Populate references
    await sprint.populate([
      { path: "projectId", select: "name description" },
      { path: "createdBy", select: "name email role" },
    ]);

    // 🔔 NOTIFY team about new sprint (PM/ADMIN + project team)
    try {
      const { default: createNotification } = await import('../utils/createNotification.js');
      const { getNotificationTargets } = await import('../utils/notificationTargets.js');
      const targetUserIds = await getNotificationTargets(sprint.projectId._id, null, 'sprintCreated');
      await createNotification({
        title: `New Sprint Created: ${sprint.name}`,
        message: `${req.user.name} created sprint "${sprint.name}" in project "${sprint.projectId.name}"`,
        type: "sprintCreated",
        activityType: "create",
        targetUserIds,
        projectId: sprint.projectId._id,
        sprintId: sprint._id,
        performedBy: req.user.id,
        metadata: { startDate: sprint.startDate, endDate: sprint.endDate }
      });
    } catch (notifError) {
      console.warn('Sprint notification failed:', notifError.message);
    }

    res.status(201).json({
      success: true,
      message: "Sprint created successfully",
      sprint,
    });
  } catch (error) {
    console.error("SPRINT CREATE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// GET ALL SPRINTS
// export const getSprints = async (req, res) => {
//   try {
//     const { projectId, status } = req.query;

//     // 🔍 Build filters with user access control
//     const filters = {};

//     if (status) {
//       if (!["Planning", "Active", "Completed"].includes(status)) {
//         return res.status(400).json({
//           success: false,
//           message:
//             "Invalid status. Must be one of: Planning, Active, Completed",
//         });
//       }
//       filters.status = status;
//     }

//     // Determine accessible project IDs
//     let accessibleProjectIds = null;
//     if (req.user.role !== "ADMIN") {
//       const projectMatch =
//         req.user.role === "PM"
//           ? { $or: [{ createdBy: req.user.id }, { projectLead: req.user.id }] }
//           : { teamMembers: req.user.id };
//       const userProjects = await Project.find(projectMatch).select("_id");
//       accessibleProjectIds = userProjects.map((p) => p._id);
//       if (accessibleProjectIds.length === 0) {
//         return res.status(200).json({
//           success: true,
//           message: "No accessible sprints found",
//           sprints: [],
//           pagination: {
//             currentPage: page,
//             totalPages: 0,
//             totalItems: 0,
//             itemsPerPage: limit,
//           },
//         });
//       }
//     }

//     // Handle projectId query param
//     if (projectId) {
//       if (
//         req.user.role !== "ADMIN" &&
//         !accessibleProjectIds.includes(projectId)
//       ) {
//         return res.status(403).json({
//           success: false,
//           message: "Access denied to this project",
//         });
//       }
//       filters.projectId = projectId;
//     } else if (accessibleProjectIds !== null) {
//       filters.projectId = { $in: accessibleProjectIds };
//     }

//     // Get sprints with pagination
//     const page = Math.max(1, parseInt(req.query.page) || 1);
//     const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
//     const skip = (page - 1) * limit;

//     const sprints = await Sprint.find(filters)
//       .populate("projectId", "name description status")
//       .populate("createdBy", "name email role")
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(limit);

//     const total = await Sprint.countDocuments(filters);

//     res.status(200).json({
//       success: true,
//       message: "Sprints retrieved successfully",
//       sprints,
//       pagination: {
//         currentPage: page,
//         totalPages: Math.ceil(total / limit),
//         totalItems: total,
//         itemsPerPage: limit,
//       },
//     });
//   } catch (error) {
//     console.error("SPRINT GET ERROR:", error.message);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };
export const getSprints = async (req, res) => {
  try {
    const { projectId } = req.query;

    let filter = {};

    if (projectId) {
      filter.projectId = projectId;
    }

let sprints = await Sprint.find(filter)
  .populate("projectId", "name")
  .populate("createdBy", "name email role")
  .sort({ createdAt: -1 });

    // RBAC: Filter sprints based on user role and project access
    if (req.user.role === "PM") {
      // PM can see sprints in projects they lead, created, or are team members of
      const pmProjects = await Project.find({
        $or: [
          { createdBy: req.user.id },
          { projectLead: req.user.id },
          { teamMembers: req.user.id },
        ],
      }).select("_id");

      const allowedIds = pmProjects.map((p) => p._id.toString());

      sprints = sprints.filter((s) =>
        allowedIds.includes(s.projectId?._id?.toString() || s.projectId?.toString())
      );

      // If specific projectId requested, verify PM has access
      if (projectId && !allowedIds.includes(projectId)) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You are not assigned to this project.",
        });
      }
    } else if (req.user.role !== "ADMIN") {
      // Non-admin, non-PM users (Developer, QA, Business User)
      const projects = await Project.find({
        $or: [
          { createdBy: req.user.id },
          { projectLead: req.user.id },
          { teamMembers: req.user.id },
        ],
      }).select("_id");

      const allowedIds = projects.map((p) => p._id.toString());

      sprints = sprints.filter((s) =>
        allowedIds.includes(s.projectId?._id?.toString() || s.projectId?.toString())
      );
    }

    res.json({
      message: "Sprints fetched successfully",
      data: sprints,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET SPRINT BY ID
export const getSprintById = async (req, res) => {
  try {
    const { id } = req.params;

    const sprint = await Sprint.findById(id)
      .populate(
        "projectId",
        "name description status priority createdBy projectLead teamMembers",
      )
      .populate("createdBy", "name email role");

    if (!sprint) {
      return res.status(404).json({
        success: false,
        message: "Sprint not found",
      });
    }

    // 🔐 Check access to sprint's project
    if (req.user.role !== "ADMIN") {
      const project = sprint.projectId;
      const isAuthorized =
        req.user.role === "PM"
          ? project.createdBy?._id.toString() === req.user.id ||
            project.projectLead?._id.toString() === req.user.id
          : project.teamMembers.some((m) => m._id.toString() === req.user.id);
      if (!isAuthorized) {
        return res.status(403).json({
          success: false,
          message: "Access denied to this sprint's project",
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Sprint retrieved successfully",
      sprint,
    });
  } catch (error) {
    console.error("SPRINT GET BY ID ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// UPDATE SPRINT (Only Admin and Project Manager)
export const updateSprint = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, startDate, endDate, goal, status } = req.body;

    // 🔐 RBAC
    if (!["ADMIN", "PM"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only Admin and Project Managers can update sprints.",
      });
    }

    // Find sprint
    const sprint = await Sprint.findById(id);
    if (!sprint) {
      return res.status(404).json({
        success: false,
        message: "Sprint not found",
      });
    }

    // 📅 Validate dates if provided
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : sprint.startDate;
      const end = endDate ? new Date(endDate) : sprint.endDate;

      if (start >= end) {
        return res.status(400).json({
          success: false,
          message: "End date must be after start date",
        });
      }

      // Project timeline validation for updates
      if (startDate && sprint.projectId.startDate && start < sprint.projectId.startDate) {
        return res.status(400).json({
          success: false,
          message: `Sprint start date cannot be before project start date (${sprint.projectId.startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })})`
        });
      }
    }

    // Capture old values BEFORE updating
    const oldStatus = sprint.status;
    const oldName = sprint.name;
    const oldGoal = sprint.goal;

    // Update fields
    if (name) sprint.name = name;
    if (startDate) sprint.startDate = new Date(startDate);
    if (endDate) sprint.endDate = new Date(endDate);
    if (goal !== undefined) sprint.goal = goal;
    if (status) {
      if (!["Planning", "Active", "Completed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status. Must be one of: Planning, Active, Completed",
        });
      }
      sprint.status = status;
    }

    await sprint.save();

    // 🔔 NOTIFY on sprint updates (PM/ADMIN + project team)
    try {
      const project = await Project.findById(sprint.projectId).select('name teamMembers projectLead createdBy');
      
      const { default: createNotification } = await import('../utils/createNotification.js');
      const { getNotificationTargets } = await import('../utils/notificationTargets.js');
      const targetUserIds = await getNotificationTargets(project._id, null, 'sprintUpdated');
      
      // Detect changes for specific messages
      const changes = [];
      if (req.body.status && req.body.status !== oldStatus) changes.push(`status to "${req.body.status}"`);
      if (req.body.name && req.body.name !== oldName) changes.push(`name to "${req.body.name}"`);
      if (req.body.startDate || req.body.endDate) changes.push('dates');
      if ('goal' in req.body && req.body.goal !== oldGoal) changes.push('goal');
      
      await createNotification({
        title: `Sprint Updated: ${sprint.name}`,
        message: `${req.user.name} updated sprint "${sprint.name}" ${changes.length ? `(${changes.join(', ')})` : ''} in "${project.name}"`,
        type: 'sprintUpdated',
        activityType: 'update',
        targetUserIds,
        projectId: project._id,
        sprintId: sprint._id,
        performedBy: req.user.id,
        metadata: { changes, oldStatus: sprint.status, newStatus: req.body.status }
      });
    } catch (notifError) {
      console.warn('Sprint update notification failed:', notifError.message);
    }

    // Populate references
    await sprint.populate([
      { path: "projectId", select: "name description" },
      { path: "createdBy", select: "name email role" },
    ]);

    res.status(200).json({
      success: true,
      message: "Sprint updated successfully",
      sprint,
    });
  } catch (error) {
    console.error("SPRINT UPDATE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// DELETE SPRINT (Only Admin and Project Manager)
export const deleteSprint = async (req, res) => {
  try {
    const { id } = req.params;

    // 🔐 RBAC
    if (!["ADMIN", "PM"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only Admin and Project Managers can delete sprints.",
      });
    }

    // Fetch sprint before delete for notification
    const sprint = await Sprint.findById(id);
    if (!sprint) {
      return res.status(404).json({
        success: false,
        message: "Sprint not found",
      });
    }

    // 🔔 NOTIFY PM/ADMIN + project team before delete
    try {
      const project = await Project.findById(sprint.projectId).select('name teamMembers projectLead createdBy');
      
      const { default: createNotification } = await import('../utils/createNotification.js');
      const { getNotificationTargets } = await import('../utils/notificationTargets.js');
      const targetUserIds = await getNotificationTargets(project._id, null, 'sprintDeleted');
      await createNotification({
        title: `Sprint Deleted: ${sprint.name}`,
        message: `${req.user.name} deleted sprint "${sprint.name}" from project "${project.name}"`,
        type: 'sprintDeleted',
        activityType: 'delete',
        targetUserIds,
        projectId: project._id,
        performedBy: req.user.id,
        metadata: { deletedBy: req.user.name, sprintId: sprint._id }
      });
    } catch (notifError) {
      console.warn('Sprint delete notification failed:', notifError.message);
    }

    await Sprint.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Sprint deleted successfully",
      sprint,
    });
  } catch (error) {
    console.error("SPRINT DELETE ERROR:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// GET SPRINT COMMENTS
export const getSprintComments = async (req, res) => {
  try {
    const { id } = req.params;

    const sprint = await Sprint.findById(id).populate('comments.user', 'name role');
    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    res.status(200).json({
      success: true,
      comments: sprint.comments
    });
  } catch (error) {
    console.error('GET SPRINT COMMENTS ERROR:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ADD SPRINT COMMENT
export const addSprintComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text required' });
    }

    const sprint = await Sprint.findById(id);
    if (!sprint) {
      return res.status(404).json({ success: false, message: 'Sprint not found' });
    }

    sprint.comments.push({
      text: text.trim(),
      user: req.user.id
    });

    await sprint.save();
    await sprint.populate('comments.user', 'name role');

    res.status(201).json({
      success: true,
      comments: sprint.comments
    });
  } catch (error) {
    console.error('ADD SPRINT COMMENT ERROR:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

