import mongoose from "mongoose";

const microsoftLoginLogSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
    },
    provider: {
      type: String,
      default: "microsoft",
    },
    status: {
      type: String,
      enum: ["success", "failed", "pending"],
      default: "pending",
    },
    step: {
      type: String,
      enum: [
        "button_click",
        "redirect_start",
        "azure_callback",
        "token_received",
        "profile_fetched",
        "user_found",
        "user_created",
        "approval_check",
        "jwt_generated",
        "final_redirect",
      ],
      required: true,
    },
    error: {
      type: String,
      default: null,
    },
    errorCode: {
      type: String,
      default: null,
    },
    ip: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    browser: {
      type: String,
    },
    device: {
      type: String,
    },
    loginTime: {
      type: Date,
      default: Date.now,
    },
    callbackTime: {
      type: Date,
    },
    sessionDuration: {
      type: Number, // ms
    },
    microsoftId: {
      type: String,
    },
    approvalStatus: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

// Index for fast queries
microsoftLoginLogSchema.index({ email: 1, createdAt: -1 });
microsoftLoginLogSchema.index({ status: 1, step: 1, createdAt: -1 });
microsoftLoginLogSchema.index({ status: "failed", createdAt: -1 });

export default mongoose.model("MicrosoftLoginLog", microsoftLoginLogSchema);
