import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";
import getNotificationTargets from "./notificationTargets.js";

/**
 * Universal notification creator with role or user targeting
 * @param {Object} options
 * @param {string} options.title - Notification title
 * @param {string} options.message - Notification body 
 * @param {string} options.type - Notification type enum
 * @param {string[]} [options.roleTargets] - ["ADMIN", "PM", ...] (legacy role targeting)
 * @param {mongoose.Types.ObjectId[]} [options.targetUserIds] - Specific user IDs (takes precedence over roleTargets)
 * @param {mongoose.Types.ObjectId} [options.taskId] - Related task
 * @param {mongoose.Types.ObjectId} [options.projectId] - Related project
 * @param {Object} [options.metadata] - Extra data
 */
export const createNotification = async (options) => {
  try {
    const { title, message, type, roleTargets, targetUserIds, taskId, projectId, metadata = {} } = options;

    // Validate required fields
    if (!title || !message || !type) {
      throw new Error('Missing required fields: title, message, type');
    }
    if (!targetUserIds && (!Array.isArray(roleTargets) || roleTargets.length === 0)) {
      throw new Error('Either targetUserIds or roleTargets required');
    }

    let userIds = [];
    let userRolesMap = new Map(); // Store roles for each user

    if (targetUserIds && targetUserIds.length > 0) {
      // 🎯 Target specific users - FETCH ACTUAL ROLES
      const users = await User.find({ 
        _id: { $in: targetUserIds },
        $or: [{status: { $ne: "Pending" }}, {approvalStatus: 'Approved'}] // Fix field mismatch
      }).select('_id role');
      
      userIds = users.map(u => u._id);
      users.forEach(user => {
        userRolesMap.set(user._id.toString(), [user.role]); // Store actual role
      });
      
      console.log(`🎯 Targeted ${userIds.length} users → roles stored`);
    } else if (roleTargets && roleTargets.length > 0) {
      // Legacy: role targeting
      const users = await User.find({ 
        role: { $in: roleTargets },
        $or: [{status: { $ne: "Pending" }}, {approvalStatus: 'Approved'}]
      }).select('_id role');
      
      userIds = users.map(u => u._id);
      roleTargets.forEach(role => userRolesMap.set(`role_${role}`, [role]));
      
      console.log(`👥 Role targeting ${roleTargets.join(', ')} → ${userIds.length} users`);
    }

    if (userIds.length === 0) {
      console.log(`ℹ️ No active users found${targetUserIds ? ' in targets' : ` for roles: ${roleTargets?.join(', ')}`}`);
      return;
    }

    // Create notifications in bulk
    const notifications = userIds.map(userId => {
      const userRoles = userRolesMap.get(userId.toString()) || roleTargets || ['USER'];
      
      return {
        userId,
        title,
        message,
        type,
        roleTargets: userRoles, // ✅ ACTUAL ROLES (not ['TARGETED'])
        taskId: taskId || null,
        projectId: projectId || null,
        metadata: {
          ...metadata,
          originalTargets: targetUserIds || roleTargets
        },
        isRead: false
      };
    });

    await Notification.insertMany(notifications, { ordered: false });
    
    // 🔌 Real-time push to online users
    if (global.io) {
      notifications.forEach(notification => {
        global.io.to(`user_${notification.userId}`).emit('newNotification', notification);
      });
      console.log(`🚀 Pushed ${notifications.length} real-time notifications`);
    }
    
    // console.log(`🔔 Created ${notifications.length} notifications${targetUserIds ? ` for ${userIds.length} targeted users` : ` for roles: ${roleTargets.join(', ')}`}`);
  } catch (error) {
    console.error('❌ Notification creation FAILED:', {
      title, 
      type, 
      targetCount: userIds?.length || 0,
      error: error.message,
      stack: error.stack
    });
    throw error; // 🚨 Surface errors to controllers
  }
};

// Role-specific presets
export const notify = {
  // ADMIN only
  adminOnly: (title, message, opts = {}) => 
    createNotification({ title, message, type: 'adminAlert', roleTargets: ['ADMIN'], ...opts }),

  // PM + ADMIN (project events)
  projectManagers: (title, message, opts = {}) => 
    createNotification({ title, message, type: 'projectUpdate', roleTargets: ['PM', 'ADMIN'], ...opts }),

  // Specific developer (task assigned)
  developer: (userId, title, message, opts = {}) => 
    createNotification({ title, message, type: 'taskAssigned', roleTargets: ['DEVELOPER'], taskId: userId, ...opts }),

  // QA team
  qaTeam: (title, message, opts = {}) => 
    createNotification({ title, message, type: 'qaAlert', roleTargets: ['QA'], ...opts }),

  // Business users (milestones)
  businessUsers: (title, message, opts = {}) => 
    createNotification({ title, message, type: 'milestoneUpdate', roleTargets: ['BUSINESS_USER'], ...opts })
};

export default createNotification;
