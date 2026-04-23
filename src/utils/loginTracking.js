// Microsoft Login Tracking Utilities
import MicrosoftLoginLog from "../models/microsoftLoginLog.js";

export const getDeviceInfo = (req) => {
  const ua = req.get("User-Agent") || "";
  const ip = req.ip || req.connection.remoteAddress || "unknown";

  // Simple browser/device detection
  let browser = "Unknown";
  let device = "Unknown";

  if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Firefox")) browser = "Firefox";
  else if (ua.includes("Safari")) browser = "Safari";
  else if (ua.includes("Edge")) browser = "Edge";

  if (ua.includes("Mobile")) device = "Mobile";
  else if (ua.includes("Tablet")) device = "Tablet";
  else device = "Desktop";

  return { ip, browser, device, userAgent: ua };
};

export const logMicrosoftLogin = async (email, step, req, options = {}) => {
  try {
    const { ip, browser, device, userAgent } = getDeviceInfo(req);
    const log = new MicrosoftLoginLog({
      email: email || "unknown",
      step,
      ip,
      browser,
      device,
      userAgent,
      ...options,
    });

    if (options.callbackTime) log.callbackTime = options.callbackTime;
    if (options.microsoftId) log.microsoftId = options.microsoftId;
    if (options.approvalStatus) log.approvalStatus = options.approvalStatus;

    await log.save();
    // console.log(`📊 MS Login Log: ${email || "unknown"} | ${step} | ${ip}`);
  } catch (error) {
    console.error("❌ Login log failed:", error.message);
  }
};

// Update log status after completion
export const updateLoginLogStatus = async (
  email,
  status,
  logId,
  sessionDuration,
) => {
  try {
    await MicrosoftLoginLog.findByIdAndUpdate(logId, {
      status,
      sessionDuration,
    });
  } catch (error) {
    console.error("❌ Update log status failed:", error.message);
  }
};
