import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";
import Sprint from "../models/sprintModel.js";
import Bug from "../models/bugModel.js";

/**
 * Get targeted userIds for notifications based on role/access rules
 * @param {ObjectId} projectId - Related project (required for most events)
 * @param {ObjectId} taskId - Related task (optional)
 * @param {string} eventType - For future event-specific logic
 * @returns {Promise<ObjectId[]>} targetUserIds
 */
export const getNotificationTargets = async (projectId, taskId = null, eventType = 'general') => {
  const targetUserIds = new Set();

  try {
    // 1. ALWAYS: ADMINS (all active)
    const admins = await User.find({ role: 'ADMIN', approvalStatus: 'Approved' }).select('_id');
    admins.forEach(admin => targetUserIds.add(admin._id));

    if (!projectId) {
      console.log('⚠️ No projectId - only notifying ADMINS');
      return Array.from(targetUserIds);
    }

    // 2. PROJECT CONTEXT: PMs (projectLead + creator + PM role teamMembers)
    const project = await Project.findById(projectId).select('projectLead createdBy teamMembers');
    if (!project) {
      console.warn('⚠️ Project not found:', projectId);
      return Array.from(targetUserIds);
    }

    // Project PMs/Leads
    if (project.projectLead) targetUserIds.add(project.projectLead);
    if (project.createdBy) targetUserIds.add(project.createdBy);

    // Team PMs
    const teamPMs = await User.find({
      _id: { $in: project.teamMembers },
      role: 'PM',
      approvalStatus: 'Approved'
    }).select('_id');
    teamPMs.forEach(pm => targetUserIds.add(pm._id));

    // 3. TASK CONTEXT (if provided): Assignees (DEV/QA only)
    let relevantUsers = [...targetUserIds]; // PMs + ADMINS base
    if (taskId) {
      const task = await Task.findById(taskId).select('assignees');
      if (task) {
        // Filter assignees: only DEV/QA/BUSINESS_USER (approved)
        const validAssignees = await User.find({
          _id: { $in: task.assignees },
          $or: [{role: 'DEVELOPER'}, {role: 'QA'}, {role: 'BUSINESS_USER'}],
          approvalStatus: 'Approved'
        }).select('_id');
        validAssignees.forEach(user => targetUserIds.add(user._id));
        relevantUsers = [...targetUserIds];
      }
    }

    // 4. PROJECT TEAM: DEV/QA/BUSINESS (for project-level events)
    if (!taskId || eventType === 'project') {  // Project-wide
      const projectTeam = await User.find({
        _id: { $in: project.teamMembers },
        $or: [{role: 'DEVELOPER'}, {role: 'QA'}, {role: 'BUSINESS_USER'}],
        approvalStatus: 'Approved'
      }).select('_id');
      projectTeam.forEach(user => targetUserIds.add(user._id));
    }

    // 5. BUG/Sprint logic (future)
    if (eventType === 'bug') {
      // Bug: task assignees + QA + PMs
    } else if (eventType === 'sprint') {
      // Sprint: project team + PMs
    }

    const finalTargets = Array.from(targetUserIds).filter(id => id);
    console.log(`🔔 Targets for ${project.name} [${eventType}]: ${finalTargets.length} users (ADMINS+PMs${taskId ? '+task assignees' : '+team'})`);
    return finalTargets;

  } catch (error) {
    console.error('❌ getNotificationTargets error:', error.message);
    return Array.from(targetUserIds); // Fallback to ADMINS
  }
};

export default getNotificationTargets;

