import User from "../models/userModel.js";
import createNotification from "../utils/createNotification.js";
import { invalidateAuthUserCache } from "../middleware/authmiddleware.js";

export const getPendingUsers = async (req, res) => {
  try {
    const pendingUsers = await User.find({ approvalStatus: "Pending" })
      .select(
        "name email role approvalStatus createdAt approvalReason approvalSource",
      )
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      message: "Pending users fetched successfully",
      data: pendingUsers.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        signupDate: new Date(user.createdAt).toLocaleDateString(),
        status: user.approvalStatus,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET rejected users (Admin only)
export const getRejectedUsers = async (req, res) => {
  try {
    const rejectedUsers = await User.find({ approvalStatus: "Rejected" })
      .select("name email role approvalStatus rejectedBy rejectedAt")
      .populate("rejectedBy", "name")
      .sort({ rejectedAt: -1 })
      .lean();

    res.json({
      message: "Rejected users fetched successfully",
      data: rejectedUsers.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        rejectedDate: user.rejectedAt
          ? new Date(user.rejectedAt).toLocaleDateString()
          : "N/A",
        rejectedBy: user.rejectedBy?.name || "Unknown",
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET edited users (Admin only)
export const getEditedUsers = async (req, res) => {
  try {
    const editedUsers = await User.find({ isEdited: true })
      .select(
        "name email role approvalStatus createdAt approvedBy approvedAt approvalReason approvalSource editedBy editedAt",
      )
      .populate("approvedBy", "name email")
      .populate("editedBy", "name email")
      .sort({ editedAt: -1 })
      .lean();

    res.json({
      message: "Edited users fetched successfully",
      data: editedUsers.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
        signupDate: user.createdAt,
        approvedBy: user.approvedBy,
        approvedAt: user.approvedAt,
        approvalReason: user.approvalReason,
        approvalSource: user.approvalSource,
        editedBy: user.editedBy?.name || "Unknown",
        editedByUser: user.editedBy,
        editedAt: user.editedAt,
        editedDate: user.editedAt
          ? new Date(user.editedAt).toLocaleDateString()
          : "N/A",
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// RE-APPROVE rejected user (Admin only)
export const reApproveUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.approvalStatus !== "Rejected") {
      return res
        .status(400)
        .json({ message: "User must be rejected to re-approve" });
    }

    user.approvalStatus = "Approved";
    user.approvedBy = req.user.id;
    user.approvedAt = new Date();
    user.approvalSource = "Admin";
    user.approvalReason = "Approved by administrator";

    // Reset rejected tracking
    user.rejectedBy = null;
    user.rejectedAt = null;

    // Reset edit tracking
    user.isEdited = false;
    user.editedBy = null;
    user.editedAt = null;

    await user.save();
    invalidateAuthUserCache(user._id);

    const userData = user.toObject();
    delete userData.password;

    res.json({
      message: "User re-approved successfully",
      user: userData,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// APPROVE user (Admin only)
export const approveUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.approvalStatus !== "Pending") {
      return res.status(400).json({
        message: "User not pending approval",
      });
    }

    // Approve user
    user.approvalStatus = "Approved";
    user.approvedBy = req.user.id;
    user.approvedAt = new Date();
    user.approvalSource = "Admin";
    user.approvalReason = "Approved by administrator";

    // Reset edit tracking
    user.isEdited = false;
    user.editedBy = null;
    user.editedAt = null;

    await user.save();
    invalidateAuthUserCache(user._id);

    // Notify the approved user
    await createNotification({
      title: "Your account is approved",
      message: `Hello ${user.name}, your account has been approved by the admin.`,
      type: "userApproved",
      targetUserIds: [user._id],
      includeNonApprovedTargets: true,
      performedBy: req.user.id,
    });

    const userData = user.toObject();
    delete userData.password;

    return res.json({
      message: "User approved successfully",
      user: userData,
    });
  } catch (error) {
    console.error("Approve user error:", error);

    return res.status(500).json({
      error: error.message,
    });
  }
};

// REJECT user (Admin only)
export const rejectUser = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.approvalStatus !== "Pending") {
      return res.status(400).json({ message: "User not pending approval" });
    }

    user.approvalStatus = "Rejected";
    user.rejectedBy = req.user.id;
    user.rejectedAt = new Date();
    await user.save();
    invalidateAuthUserCache(user._id);

    // Notify the rejected user
    await createNotification({
      title: "Your account was rejected",
      message: `Hello ${user.name}, your account approval was rejected by the admin.`,
      type: "approvalUpdated",
      targetUserIds: [user._id],
      includeNonApprovedTargets: true,
      performedBy: req.user.id,
      metadata: {
        previousStatus: "Pending",
        newStatus: "Rejected",
      },
    });

    res.json({ message: "User rejected successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// UPDATE any user details (Admin only) - Generic update with edit tracking
export const updateUser = async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validate role
    const validRoles = ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const hasChanges =
      name !== user.name || email !== user.email || role !== user.role;

    const previousRole = user.role;

    if (hasChanges) {
      // Track edits
      user.isEdited = true;
      user.editedBy = req.user.id;
      user.editedAt = new Date();
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;

    const roleChanged = role && role !== previousRole;

    await user.save();
    invalidateAuthUserCache(user._id);

    if (roleChanged) {
      global.io?.to(`user_${user._id}`).emit("user:role-changed", {
        userId: user._id.toString(),
        previousRole,
        newRole: user.role,
      });

      await createNotification({
        title: "Your role has been updated",
        message: `Hello ${user.name}, your role was changed from ${previousRole} to ${user.role} by the admin.`,
        type: "userRoleChanged",
        targetUserIds: [user._id],
        includeNonApprovedTargets: true,
        performedBy: req.user.id,
        metadata: {
          previousRole,
          newRole: user.role,
        },
      });
    }

    const userData = user.toObject();

    delete userData.password;

    res.json({
      message: "User updated successfully",
      user: userData,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
