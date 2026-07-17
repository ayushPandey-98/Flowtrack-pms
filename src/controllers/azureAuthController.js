import User from "../models/userModel.js";
import jwt from "jsonwebtoken";

import MicrosoftLoginLog from "../models/microsoftLoginLog.js";
import { getDeviceInfo, logMicrosoftLogin } from "../utils/loginTracking.js";
import {
  isTrustedDomain,
  getAutoApprovalDetails,
} from "../utils/domainHelper.js";

import { ConfidentialClientApplication } from "@azure/msal-node";
import axios from "axios";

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

// Microsoft Azure AD OAuth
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
    const { code } = req.query;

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
      accountEnabled,
    } = profile;

    const profileEmail = email || userPrincipalName;
    const avatar = accountEnabled
      ? "https://graph.microsoft.com/v1.0/me/photo/$value"
      : null;

    logMicrosoftLogin(profileEmail, "profile_fetched", req, {
      microsoftId,
      callbackTime: new Date(),
    });

    // Find or create user
    let user = await User.findOne({ email: profileEmail });

    if (!user) {
      logMicrosoftLogin(profileEmail, "user_created", req);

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
      if (user.approvalStatus !== "Approved" && isTrustedDomain(profileEmail)) {
        Object.assign(user, getAutoApprovalDetails());
        await user.save();

        logMicrosoftLogin(profileEmail, "user_auto_approved", req, {
          approvalSource: "Automatic",
        });
      }

      logMicrosoftLogin(profileEmail, "user_found", req, {
        approvalStatus: user.approvalStatus,
        approvalSource: user.approvalSource,
      });
    }

    logMicrosoftLogin(profileEmail, "approval_check", req, {
      approvalStatus: user.approvalStatus,
    });

    if (user.approvalStatus !== "Approved") {
      logMicrosoftLogin(profileEmail, "final_redirect", req, {
        status: "pending",
        approvalStatus: user.approvalStatus,
        sessionDuration: Date.now() - startTime,
      });

      const frontendUrl = process.env.CLIENT_URL || "http://localhost:5173";
      const redirectUrl = `${frontendUrl}/waiting-approval?status=${user.approvalStatus}&email=${encodeURIComponent(
        profileEmail,
      )}&provider=microsoft`;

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

    const frontendUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const userObj = user.toObject();
    delete userObj.password;

    const frontendDashboardUrl = `${frontendUrl}/auth-success?token=${token}&user=${encodeURIComponent(
      JSON.stringify(userObj),
    )}`;

    res.redirect(frontendDashboardUrl);
  } catch (error) {
    logMicrosoftLogin("unknown", "azure_callback", req, {
      status: "failed",
      error: error.message,
      errorCode: error.code || "unknown_error",
      ip: deviceInfo.ip,
      sessionDuration: Date.now() - startTime,
    });

    console.error("Azure callback error:", error);
    res.status(500).json({
      message: "Authentication failed",
      error: error.message,
    });
  }
};

// GET all Microsoft login logs (Admin only)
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

// GET Microsoft login errors only (Admin only)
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
