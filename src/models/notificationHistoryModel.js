import mongoose from "mongoose";

// Archive model for notifications older than 7 days.
// Intentionally does NOT use TTL so history is retained.
const notificationHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 100,
    },
    message: {
      type: String,
      required: true,
      maxlength: 500,
    },
    type: {
      type: String,
      required: true,
      enum: [
        // Project activities
        "projectCreated",
        "projectUpdated",
        "projectDeleted",
        "projectAssigned",
        // Sprint activities
        "sprintCreated",
        "sprintUpdated",
        "sprintDeleted",
        // Task activities
        "taskCreated",
        "taskUpdated",
        "taskDeleted",
        "taskAssigned",
        "taskStatusChanged",
        "taskDeadlineUpdated",
        "taskCommentAdded",
        // Team activities
        "teamMemberAdded",
        "teamMemberRemoved",
        // Bug activities
        "bugCreated",
        "bugUpdated",
        "bugDeleted",
        "bugStatusChanged",
        // General activities
        "deadlineChanged",
        "approvalUpdated",
        "userRoleChanged",
        "userApproved",
        "adminAlert",
      ],
    },
    roleTargets: [
      {
        type: String,
        enum: ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"],
        required: true,
      },
    ],

    // Related entities
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },
    sprintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sprint",
    },
    bugId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bug",
    },

    // Activity tracking
    activityType: {
      type: String,
      enum: [
        "create",
        "update",
        "delete",
        "status_change",
        "assign",
        "remove",
        "comment",
        "deadline",
      ],
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Read status at time of archiving
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    // Keep indexes similar to Notification for faster archiving queries
    indexes: [
      { userId: 1, isRead: 1, createdAt: -1 },
      { projectId: 1, userId: 1 },
      { taskId: 1, userId: 1 },
      { projectId: 1, createdAt: -1 },
      { isRead: 1, createdAt: -1 },
    ],
  },
);

export default mongoose.model("NotificationHistory", notificationHistorySchema);
