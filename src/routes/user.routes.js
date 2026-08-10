import express from "express";
import User from "../models/userModel.js";
import {
  invalidateAuthUserCache,
  protect,
} from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";
import {
  isTrustedDomain,
  getAutoApprovalDetails,
} from "../utils/domainHelper.js";

const router = express.Router();

/**
 * GET ALL USERS
 * ADMIN → all users
 * HR → all users
 * PM → all users (for project team assignment)
 */
router.get("/", protect, async (req, res) => {
  try {
    let users;

    if (["ADMIN", "HR", "PM", "DEVELOPER", "QA"].includes(req.user.role)) {
      let usersQuery = User.find().select("-password");
      if (req.user.role === "ADMIN") {
        usersQuery = usersQuery
          .populate("approvedBy", "name email")
          .populate("editedBy", "name email");
      }
      users = await usersQuery.lean();
    } else {
      return res.status(403).json({
        message: "Access denied - Insufficient permissions to view users",
      });
    }

    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * CREATE USER (HR only)
 */
router.post("/", protect, allowRoles("HR"), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const userData = {
      name,
      email,
      password,
      role,
      ...(isTrustedDomain(email)
        ? getAutoApprovalDetails()
        : { approvalStatus: "Pending" }),
    };
    const user = await User.create(userData);

    // Notifications for approval workflow
    // - Trusted domain: auto-approved notification
    // - Otherwise: approval request notification (Pending)
    try {
      // Inline import to avoid circular deps concerns
      const createNotification = (
        await import("../utils/createNotification.js")
      ).default;

      await createNotification({
        title: isTrustedDomain(email)
          ? "Your account is approved"
          : "Approval request submitted",
        message: isTrustedDomain(email)
          ? `Hello ${name}, your account was automatically approved. You can now log in.`
          : `Hello ${name}, your account request has been submitted for admin approval.`,
        type: isTrustedDomain(email) ? "userApproved" : "approvalUpdated",
        targetUserIds: [user._id],
        includeNonApprovedTargets: true,
        performedBy: req.user.id,
        metadata: {
          approvalSource: isTrustedDomain(email) ? "Automatic" : "AdminReview",
          approvalStatus: userData.approvalStatus,
        },
      });
    } catch (e) {
      console.error("User-creation notification failed:", e?.message || e);
    }

    res.json(userData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get("/me", protect, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});
/**
 * UPDATE USER (Admin/HR only) - Generic update
 */
router.put("/:id", protect, allowRoles("ADMIN", "HR"), async (req, res) => {
  try {
    const { name, email, role, password } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const validRoles = ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const previousRole = user.role;
    const hasChanges =
      name !== user.name || email !== user.email || role !== user.role;
    if (hasChanges) {
      // Track edits
      user.isEdited = true;
      user.editedBy = req.user.id;
      user.editedAt = new Date();
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    if (password) user.password = password;

    const updatedUser = await user.save();
    invalidateAuthUserCache(updatedUser._id);

    if (updatedUser.role !== previousRole) {
      global.io?.to(`user_${updatedUser._id}`).emit("user:role-changed", {
        userId: updatedUser._id.toString(),
        previousRole,
        newRole: updatedUser.role,
      });
    }

    // Sanitize response
    const userResponse = updatedUser.toObject();
    delete userResponse.password;

    res.json({
      message: "User updated successfully",
      user: userResponse,
    });
  } catch (err) {
    console.error("User update error:", err); // For debugging
    if (err.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.values(err.errors).map((e) => e.message),
      });
    }
    if (err.code === 11000) {
      return res.status(400).json({
        message: "Duplicate field value entered",
      });
    }
    res.status(500).json({
      message: "Server error during update",
      error:
        process.env.NODE_ENV === "development"
          ? err.message
          : "Internal server error",
    });
  }
});

/**
 * DELETE USER (HR only)
 */
router.delete("/:id", protect, allowRoles("HR"), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    invalidateAuthUserCache(req.params.id);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
