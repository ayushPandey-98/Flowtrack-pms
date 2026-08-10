import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "api",
        "change",
        "database",
        "cloud",
        "server",
        "audit",
        "deployment",
      ],
      default: "api",
      index: true,
    },
    level: {
      type: String,
      enum: ["info", "warn", "error"],
      default: "info",
      index: true,
    },
    event: { type: String, trim: true },
    action: { type: String, trim: true, index: true },
    method: { type: String, trim: true },
    path: { type: String, trim: true, index: true },
    route: { type: String, trim: true },
    statusCode: { type: Number, index: true },
    success: { type: Boolean, index: true },
    durationMs: Number,
    cacheStatus: { type: String, enum: ["HIT", "MISS", "BYPASS"] },

    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    actorName: { type: String, trim: true, index: true },
    actorEmail: { type: String, trim: true, lowercase: true },
    actorRole: { type: String, trim: true, index: true },
    orgId: { type: String, trim: true, default: "" },

    ip: String,
    userAgent: String,
    requestId: { type: String, trim: true, default: "" },
    bodyKeys: { type: [String], default: [] },
    queryKeys: { type: [String], default: [] },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    projectId: { type: String, trim: true, default: "" },
    projectName: { type: String, trim: true, default: "" },
    ticketNo: { type: String, trim: true, default: "" },
    changes: mongoose.Schema.Types.Mixed,
    error: {
      name: String,
      message: String,
      code: mongoose.Schema.Types.Mixed,
    },
    provider: String,
    resource: mongoose.Schema.Types.Mixed,

    deployment: {
      deploymentId: { type: String, index: true },
      provider: String,
      siteName: String,
      version: String,
      environment: String,
      status: {
        type: String,
        enum: ["starting", "running", "stopped", "failed"],
      },
      deployedAt: Date,
      startedAt: Date,
      readyAt: Date,
      stoppedAt: Date,
      lastHeartbeatAt: Date,
      startupDurationMs: Number,
      downtimeMs: Number,
      port: Number,
      host: String,
    },
  },
  {
    collection: "audit_logs",
    timestamps: true,
    strict: false,
  },
);

auditLogSchema.index({ type: 1, createdAt: -1 });
auditLogSchema.index({ actorRole: 1, createdAt: -1 });
auditLogSchema.index({ success: 1, createdAt: -1 });
auditLogSchema.index({ statusCode: 1, createdAt: -1 });

export default mongoose.models.AuditLog ||
  mongoose.model("AuditLog", auditLogSchema);
