import UserIssue from "../models/userIssueModel.js";

export const createUserIssue = async (req, res) => {
  try {
    // Backward compatible parsing:
    // - Current API contract: { message }
    // - Previous/incorrect contract from UI: { title, description }
    const { message, title, description } = req.body;

    let msg = typeof message === "string" ? message.trim() : "";

    if (!msg) {
      const t = typeof title === "string" ? title.trim() : "";
      const d = typeof description === "string" ? description.trim() : "";

      if (t && d) msg = `${t}: ${d}`;
      else msg = d || t;
    }

    if (!msg) {
      return res.status(400).json({
        success: false,
        message: "Issue message is required",
      });
    }

    const role = req.user?.role;

    const created = await UserIssue.create({
      message: msg,
      submittedBy: req.user?.id,
      role: role || "UNKNOWN",
      status: "OPEN",
    });

    // 🔔 NOTIFICATION: notify ADMIN only about new user issue
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");

      const adminTargets = ["ADMIN"];

      await createNotification({
        title: "New Issue Submitted",
        message: `${req.user.name} submitted an issue: ${msg}`,
        type: "adminAlert",
        activityType: "create",
        roleTargets: adminTargets,
        targetUserIds: [],
        performedBy: req.user?.id,
        metadata: {
          issueId: created?._id,
          submittedBy: req.user?.id,
          issueRole: role,
          status: created?.status,
        },
      });
    } catch (notifError) {
      console.warn("Issue notification failed:", notifError.message);
    }

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      message: e?.message || "Failed to submit issue",
    });
  }
};


export const listUserIssuesForAdmin = async (req, res) => {
  try {
    // Admin-only due to route middleware (allowRoles) but keep filtering safe anyway.
    const issues = await UserIssue.find()
      .sort({ createdAt: -1 })
      .populate("submittedBy", "name email role")
      .lean();

    return res.status(200).json({
      success: true,
      data: issues,
    });
  } catch (e) {
    return res.status(500).json({
      success: false,
      message: e?.message || "Failed to load issues",
    });
  }
};

