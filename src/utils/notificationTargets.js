import User from "../models/userModel.js";
import Project from "../models/projectModel.js";
import Task from "../models/taskModel.js";

/**
 * Get targeted userIds for notifications based on role/access rules
 * 
 * IMPORTANT: This function returns project-relevant users only.
 * Admin filtering is handled separately in the notification controller.
 * 
 * @param {ObjectId} projectId - Related project (required)
 * @param {ObjectId} taskId - Related task (optional)
 * @param {string} eventType - Event type for specific logic
 * @returns {Promise<ObjectId[]>} targetUserIds - Unique user IDs
 */
export const getNotificationTargets = async (projectId, taskId = null, eventType = 'general') => {
  const targetUserIds = new Set();

  try {
    if (!projectId) {
      console.log('⚠️ No projectId provided');
      return [];
    }

    // Get project with team members
    const project = await Project.findById(projectId).select('projectLead createdBy teamMembers');
    if (!project) {
      console.warn('⚠️ Project not found:', projectId);
      return [];
    }

    // 1. Project Lead
    if (project.projectLead) targetUserIds.add(project.projectLead);

    // 2. Project Creator
    if (project.createdBy) targetUserIds.add(project.createdBy);

    // 3. Team Members (DEV/QA/BUSINESS)
    if (project.teamMembers && project.teamMembers.length > 0) {
      const teamMembers = await User.find({
        _id: { $in: project.teamMembers },
        approvalStatus: 'Approved'
      }).select('_id role');
      
      teamMembers.forEach(member => {
        targetUserIds.add(member._id);
      });
    }

    // 4. Task Assignees (if taskId provided)
    if (taskId) {
      const task = await Task.findById(taskId).select('assignees');
      if (task && task.assignees) {
        task.assignees.forEach(assignee => {
          targetUserIds.add(assignee);
        });
      }
    }

    // 5. All Admins (so admins see all project activity)
    const admins = await User.find({
      role: 'ADMIN',
      approvalStatus: 'Approved'
    }).select('_id role');
    
    admins.forEach(admin => {
      targetUserIds.add(admin._id);
    });

    const finalTargets = Array.from(targetUserIds).filter(id => id);
    console.log(`🔔 Targets for project [${eventType}]: ${finalTargets.length} users`);
    return finalTargets;

  } catch (error) {
    console.error('❌ getNotificationTargets error:', error.message);
    return [];
  }
};

/**
 * Get notification targets for a specific user role
 * Used by notification controller for role-based filtering
 * 
 * @param {string} userRole - User's role
 * @param {ObjectId} userId - User's ID
 * @returns {Promise<ObjectId[]>} targetUserIds
 */
export const getTargetsByRole = async (userRole, userId) => {
  const targetUserIds = new Set();

  try {
    // ADMIN: Get all users
    if (userRole === 'ADMIN') {
      const allUsers = await User.find({ 
        approvalStatus: 'Approved'
      }).select('_id');
      allUsers.forEach(user => targetUserIds.add(user._id));
      return Array.from(targetUserIds);
    }

    // PM: Get projects they created or lead
    if (userRole === 'PM') {
      const pmProjects = await Project.find({
        $or: [
          { createdBy: userId },
          { projectLead: userId }
        ]
      }).select('_id teamMembers projectLead createdBy');
      
      pmProjects.forEach(project => {
        if (project.projectLead) targetUserIds.add(project.projectLead);
        if (project.createdBy) targetUserIds.add(project.createdBy);
        project.teamMembers?.forEach(member => targetUserIds.add(member));
      });
      
      return Array.from(targetUserIds);
    }

    // DEVELOPER/QA: Get only assigned projects
    if (userRole === 'DEVELOPER' || userRole === 'QA') {
      const userProjects = await Project.find({
        teamMembers: userId
      }).select('_id teamMembers projectLead createdBy');
      
      userProjects.forEach(project => {
        if (project.projectLead) targetUserIds.add(project.projectLead);
        if (project.createdBy) targetUserIds.add(project.createdBy);
        project.teamMembers?.forEach(member => targetUserIds.add(member));
      });
      
      return Array.from(targetUserIds);
    }

    return [];
  } catch (error) {
    console.error('❌ getTargetsByRole error:', error.message);
    return [];
  }
};

export default getNotificationTargets;

