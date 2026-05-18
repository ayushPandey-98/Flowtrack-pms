import mongoose from "mongoose";

const bugSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Bug title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
    },
    severity: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
    },
    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "WONT_FIX"],
      default: "OPEN",
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: [true, "Task is required for bug report"],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Optional attachments metadata (Excel only)
    // Note: This app currently does not implement file storage (multer). Attachments are persisted as JSON.
    attachments: [
      {
        fileName: { type: String, trim: true },
        fileSize: { type: Number },
        mimeType: { type: String, trim: true },
        // base64 content (optional)
        contentBase64: { type: String },
        // optional URL if uploaded elsewhere
        url: { type: String, trim: true },
        uploadedAt: { type: Date },
      },
    ],
  },
  { timestamps: true },
);

// Index for efficient QA queries
bugSchema.index({ reportedBy: 1, status: 1 });
bugSchema.index({ taskId: 1 });
bugSchema.index({ status: 1, severity: 1 });

export default mongoose.model("Bug", bugSchema);
