import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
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
      enum: [
        "taskAssigned", 
        "taskStatusChanged", 
        "taskCommentAdded",
        "taskDeadlineUpdated", 
        "projectAssigned",
        "projectCreated",
        "projectUpdated", 
        "projectDeleted",
        "teamAdded",
        "teamRemoved",
        "sprintCreated",
        "sprintUpdated",
        "sprintDeleted",
        "bugReported",
        "bugResolved",
        "bugFixed",
        "approvalUpdated",
        "userRoleChanged",
        "deadlineChanged",
        "userApproved",
        "taskDeleted",
        "adminAlert"
      ],
      required: true,
    },
    roleTargets: [{
      type: String,
      enum: ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"],
      required: true
    }],
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // extra data like old/new status
    },
  },
  { 
    timestamps: true,
    // Compound index for efficient unread count queries
    indexes: [
      { userId: 1, isRead: 1, createdAt: -1 },
      { projectId: 1, userId: 1 },
      { taskId: 1, userId: 1 },
      { projectId: 1, createdAt: -1 },
      { isRead: 1, createdAt: -1 }
    ]
  }
);

export default mongoose.model("Notification", notificationSchema);

