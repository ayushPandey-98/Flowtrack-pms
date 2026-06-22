import User from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";

import MicrosoftLoginLog from "../models/microsoftLoginLog.js";
import { getDeviceInfo, logMicrosoftLogin } from "../utils/loginTracking.js";
import {
  isTrustedDomain,
  getAutoApprovalDetails,
} from "../utils/domainHelper.js";

// REGISTER - Creates PENDING user (admin approval required)
export const register = async (req, res) => {
  const { name, email, password, role } = req.body;

  try {
    const userExists = await User.findOne({
      $or: [{ email }, { name }],
    });

    if (userExists) {
      return res
        .status(400)
        .json({ message: "User with this email or name already exists" });
    }

    const validRoles = ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"];
    const userRole = role && validRoles.includes(role) ? role : "DEVELOPER";

    const userData = {
      name,
      email,
      password,
      role: userRole,
      ...(isTrustedDomain(email)
        ? getAutoApprovalDetails()
        : { approvalStatus: "Pending" }),
    };

    const user = new User(userData);
    await user.save();

    const isAutoApproved = user.approvalStatus === "Approved";

    res.json({
      message: isAutoApproved
        ? "Trusted company email detected. Account auto-approved and ready!"
        : "Account created. Waiting for admin approval.",
      user: {
        id: userData._id,
        name,
        email,
        role: userRole,
        approvalStatus: user.approvalStatus,
      },
      autoApproved: isAutoApproved,
    });
  } catch (error) {
    console.error("Registration error:", error); // Server log
    let errorMsg = "Registration failed. Please try again.";

    if (error.code === 11000) {
      errorMsg = "User with this email or name already exists.";
    } else if (error.name === "ValidationError") {
      errorMsg = `Validation error: ${Object.values(error.errors)
        .map((e) => e.message)
        .join(", ")}`;
    }

    res.status(500).json({ message: errorMsg });
  }
};

// LOGIN - Check approval status
export const login = async (req, res) => {
  const { name, password } = req.body;

  try {
    const user = await User.findOne({ name }).lean();

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    if (user.password !== password) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // 🔐 Check approval status
    if (user.approvalStatus !== "Approved") {
      return res.status(403).json({
        message: "Account not approved yet.",
        status: user.approvalStatus,
        email: user.email,
        redirect: user.approvalStatus === "Rejected" ? "/rejected" : "/waiting",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "7d" },
    );

    delete user.password;

    res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUBLIC - Used by the waiting approval page to check whether access is ready
export const getUserStatus = async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email || "").trim();

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email }).lean();

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        status: "NotFound",
      });
    }

    return res.json({
      status: user.approvalStatus,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ADMIN APIs - Pending User Management

// GET pending signup requests (Admin only)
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
      .select("name email role editedBy editedAt")
      .populate("editedBy", "name")
      .sort({ editedAt: -1 })
      .lean();

    res.json({
      message: "Edited users fetched successfully",
      data: editedUsers.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        editedBy: user.editedBy?.name || "Unknown",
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
    // Reset rejected tracking
    user.rejectedBy = null;
    user.rejectedAt = null;
    // Reset edit tracking
    user.isEdited = false;
    user.editedBy = null;
    user.editedAt = null;
    await user.save();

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

    // Reset edit tracking
    user.isEdited = false;
    user.editedBy = null;
    user.editedAt = null;

    await user.save();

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
    if (hasChanges) {
      // Track edits
      user.isEdited = true;
      user.editedBy = req.user.id;
      user.editedAt = new Date();
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    await user.save();

    res.json({
      message: "User updated successfully",
      user: userData,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET all Microsoft login logs
export const getMicrosoftLoginLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, email, step, status } = req.query;
    const query = { provider: "microsoft" };

    if (email) query.email = { $regex: email, $options: "i" };
    if (step) query.step = step;
    if (status) query.status = status;

    const logs = await MicrosoftLoginLog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await MicrosoftLoginLog.countDocuments(query);

    res.json({
      message: "Microsoft login logs fetched successfully",
      data: logs.map((log) => ({
        id: log._id,
        email: log.email,
        step: log.step,
        status: log.status || "pending",
        ip: log.ip,
        browser: log.browser,
        device: log.device,
        loginTime: new Date(log.loginTime).toLocaleString(),
        callbackTime: log.callbackTime
          ? new Date(log.callbackTime).toLocaleString()
          : null,
        sessionDuration: log.sessionDuration
          ? `${Math.round(log.sessionDuration / 1000)}s`
          : null,
        error: log.error,
        createdAt: new Date(log.createdAt).toLocaleString(),
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET Microsoft login errors only
export const getMicrosoftLoginErrors = async (req, res) => {
  try {
    const { page = 1, limit = 20, email, error } = req.query;
    const query = {
      provider: "microsoft",
      status: "failed",
      error: { $ne: null },
    };

    if (email) query.email = { $regex: email, $options: "i" };
    if (error) query.error = { $regex: error, $options: "i" };

    const logs = await MicrosoftLoginLog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await MicrosoftLoginLog.countDocuments(query);

    // Common errors stats
    const errorStats = await MicrosoftLoginLog.aggregate([
      {
        $match: {
          provider: "microsoft",
          status: "failed",
          error: { $ne: null },
        },
      },
      { $group: { _id: "$errorCode", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      message: "Microsoft login errors fetched successfully",
      data: logs.map((log) => ({
        id: log._id,
        email: log.email,
        step: log.step,
        error: log.error,
        errorCode: log.errorCode,
        ip: log.ip,
        browser: log.browser,
        device: log.device,
        loginTime: new Date(log.loginTime).toLocaleString(),
        createdAt: new Date(log.createdAt).toLocaleString(),
      })),
      stats: {
        totalErrors: total,
        topErrors: errorStats,
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Microsoft Azure AD OAuth
import { ConfidentialClientApplication } from "@azure/msal-node";
import axios from "axios";

let msalApp = null;

// const initMsal = () => {
//  if (process.env.AZURE_AD_DISABLED === "true") {
//     console.warn("Azure AD disabled - skipping MSAL init");
//     return null;
//   }

//   if (!msalApp) {
//     try {
//       const msalConfig = {
//         auth: {
//           clientId: process.env.AZURE_AD_CLIENT_ID,
//           authority: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}`,
//           clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
//         },
//       };
//       msalApp = new ConfidentialClientApplication(msalConfig);
//       console.log("✅ MSAL initialized");
//     } catch (error) {
//       console.error("❌ MSAL init failed:", error.message);
//       msalApp = null;
//     }
//   }
//   return msalApp;
// };


const initMsal = () => {
  try {
    return new ConfidentialClientApplication({
      auth: {
        clientId: process.env.AZURE_AD_CLIENT_ID,
        authority: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}`,
        clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
      },
    });
  } catch (error) {
    console.error("MSAL Init Error:", error);
    return null;
  }
};
const SCOPES = ["https://graph.microsoft.com/User.Read"];

// export const azureAuth = async (req, res) => {
//   // console.log("🔵 AzureAuth HIT", { query: req.query });

//   // Track button click / redirect start
//   const deviceInfo = getDeviceInfo(req);
//   logMicrosoftLogin("unknown", "redirect_start", req, {
//     ip: deviceInfo.ip,
//   });

//   const app = initMsal();
//   if (!app) {
//     logMicrosoftLogin("unknown", "redirect_start", req, {
//       status: "failed",
//       error: "MSAL disabled",
//       ip: deviceInfo.ip,
//     });
//     console.log("❌ AzureAuth: MSAL disabled");
//     return res.status(503).json({
//       error: "Azure AD not configured. Use email/password login or setup .env",
//     });
//   }

//   try {
//     const authUrl = await app.getAuthCodeUrl({
//       scopes: SCOPES,
//       redirectUri: process.env.AZURE_AD_REDIRECT_URI,
//       state: req.query.state || "",
//     });
//     // console.log("🔵 AzureAuth: Redirecting to MS:", authUrl);
//     res.redirect(authUrl);
//   } catch (error) {
//     logMicrosoftLogin("unknown", "redirect_start", req, {
//       status: "failed",
//       error: error.message,
//       errorCode: "auth_url_failed",
//       ip: deviceInfo.ip,
//     });
//     console.error("❌ AzureAuth error:", error.message);
//     res.status(500).json({ error: "Auth URL generation failed" });
//   }
// };

export const azureAuth = async (req, res) => {
  try {
    console.log("🔵 /api/auth/azure route hit");

    const app = initMsal();

    if (!app) {
      console.log("❌ MSAL not initialized");

      return res.status(500).json({
        message: "Microsoft login configuration failed",
      });
    }

    const authUrl = await app.getAuthCodeUrl({
      scopes: ["https://graph.microsoft.com/User.Read"],
      redirectUri: process.env.AZURE_AD_REDIRECT_URI,
    });

    // console.log("✅ Redirect URL Generated");
    console.log(authUrl);

    return res.redirect(authUrl);
  } catch (error) {
    console.error("❌ AzureAuth Error:", error);

    return res.status(500).json({
      message: "Azure login failed",
      error: error.message,
    });
  }
};
export const azureCallback = async (req, res) => {
  const startTime = Date.now();
  const deviceInfo = getDeviceInfo(req);

  // Track callback hit
  logMicrosoftLogin("unknown", "azure_callback", req);

  const app = initMsal();
  if (!app) {
    logMicrosoftLogin("unknown", "azure_callback", req, {
      status: "failed",
      error: "MSAL disabled",
      ip: deviceInfo.ip,
    });
    return res.status(503).json({
      error: "Azure AD not configured. Use email/password login or setup .env",
    });
  }

  try {
    const { code, state } = req.query;

    if (!code) {
      logMicrosoftLogin("unknown", "azure_callback", req, {
        status: "failed",
        error: "No authorization code",
        ip: deviceInfo.ip,
      });
      return res.status(400).json({ message: "Authorization code not found" });
    }

    // Exchange code for token
    logMicrosoftLogin("unknown", "token_received", req);
    const tokenResponse = await app.acquireTokenByCode({
      code,
      scopes: SCOPES,
      redirectUri: process.env.AZURE_AD_REDIRECT_URI,
    });

    if (!tokenResponse || !tokenResponse.accessToken) {
      logMicrosoftLogin("unknown", "token_received", req, {
        status: "failed",
        error: "No access token received",
        ip: deviceInfo.ip,
      });
      return res
        .status(400)
        .json({ message: "Failed to acquire access token" });
    }

    // Get MS profile
    logMicrosoftLogin("unknown", "profile_fetched", req);
    const profileResponse = await axios.get(
      "https://graph.microsoft.com/v1.0/me",
      {
        headers: { Authorization: `Bearer ${tokenResponse.accessToken}` },
      },
    );

    const profile = profileResponse.data;
    const {
      displayName: name,
      mail: email,
      id: microsoftId,
      userPrincipalName,
    } = profile;
    const profileEmail = email || userPrincipalName;
    const avatar = profile.accountEnabled
      ? "https://graph.microsoft.com/v1.0/me/photo/$value"
      : null;

    logMicrosoftLogin(profileEmail, "profile_fetched", req, {
      microsoftId,
      callbackTime: new Date(),
    });

    // Find or create user
    let user = await User.findOne({
      email: profileEmail,
    });

    if (!user) {
      logMicrosoftLogin(profileEmail, "user_created", req);
      // Create pending MS user
      const msUserData = {
        name,
        email: profileEmail,
        avatar,
        password: "ms-" + Date.now(),
        role: "DEVELOPER",
        ...(isTrustedDomain(profileEmail)
          ? getAutoApprovalDetails()
          : { approvalStatus: "Pending" }),
      };

      user = new User(msUserData);
      await user.save();
      logMicrosoftLogin(
        profileEmail,
        `user_${isTrustedDomain(profileEmail) ? "auto_approved" : "created_pending"}`,
        req,
        {
          approvalSource: user.approvalSource,
        },
      );
    } else {
      // Check if existing user can be auto-approved
      if (user.approvalStatus !== "Approved" && isTrustedDomain(profileEmail)) {
        Object.assign(user, getAutoApprovalDetails());
        await user.save();
        logMicrosoftLogin(profileEmail, "user_auto_approved", req, {
          approvalSource: "Autometic",
        });
      }
      logMicrosoftLogin(profileEmail, "user_found", req, {
        approvalStatus: user.approvalStatus,
        approvalSource: user.approvalSource,
      });
    }

    // Check approval status
    logMicrosoftLogin(profileEmail, "approval_check", req, {
      approvalStatus: user.approvalStatus,
    });

    if (user.approvalStatus !== "Approved") {
      logMicrosoftLogin(profileEmail, "final_redirect", req, {
        status: "pending",
        approvalStatus: user.approvalStatus,
        sessionDuration: Date.now() - startTime,
      });
      // Redirect to frontend waiting page
      const frontendUrl = process.env.CLIENT_URL || "http://localhost:5173";
      const redirectUrl = `${frontendUrl}/waiting-approval?status=${user.approvalStatus}&email=${encodeURIComponent(profileEmail)}&provider=microsoft`;
      return res.redirect(redirectUrl);
    }

    // Generate JWT
    logMicrosoftLogin(profileEmail, "jwt_generated", req);
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "15d" },
    );

    logMicrosoftLogin(profileEmail, "final_redirect", req, {
      status: "success",
      sessionDuration: Date.now() - startTime,
    });

    // Redirect to frontend with token - UNIFIED /auth-success
    const frontendUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const userObj = user.toObject();
    delete userObj.password;
    console.log(
      "🔗 Backend redirect to:",
      `${frontendUrl}/auth-success?token=${token.substring(0, 20)}...`,
    );
    const frontendDashboardUrl = `${frontendUrl}/auth-success?token=${token}&user=${encodeURIComponent(JSON.stringify(userObj))}`;
    res.redirect(frontendDashboardUrl);
    // console.log("🔗 Final redirect (unified):", frontendDashboardUrl);
  } catch (error) {
    logMicrosoftLogin("unknown", "azure_callback", req, {
      status: "failed",
      error: error.message,
      errorCode: error.code || "unknown_error",
      ip: deviceInfo.ip,
      sessionDuration: Date.now() - startTime,
    });
    console.error("Azure callback error:", error);
    res
      .status(500)
      .json({ message: "Authentication failed", error: error.message });
  }
};
