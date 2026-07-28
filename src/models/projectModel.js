import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,

    status: {
      type: String,
      enum: ["Planning", "Active", "Completed"],
      default: "Planning",
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    startDate: Date,
    endDate: Date,

    projectLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    teamMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    tasks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],

    attachments: [
      {
        fileName: { type: String },
        storedName: { type: String },
        blobName: { type: String },
        fileMime: { type: String },
        fileSize: { type: Number },
        fileUrl: { type: String },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

projectSchema.index({ createdBy: 1, createdAt: -1 });
projectSchema.index({ projectLead: 1, createdAt: -1 });
projectSchema.index({ teamMembers: 1, createdAt: -1 });
projectSchema.index({ status: 1, priority: 1, createdAt: -1 });

export default mongoose.model("Project", projectSchema);
