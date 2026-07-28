import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const userCache = new Map();
const userRequests = new Map();
const USER_CACHE_TTL_MS = Math.max(
  1000,
  Number(process.env.AUTH_USER_CACHE_TTL_MS || 10000),
);
const MAX_CACHED_USERS = 1000;

const cacheUser = (userId, user) => {
  if (userCache.size >= MAX_CACHED_USERS) {
    const oldestKey = userCache.keys().next().value;
    if (oldestKey) userCache.delete(oldestKey);
  }
  userCache.set(userId, {
    user,
    expiresAt: Date.now() + USER_CACHE_TTL_MS,
  });
  return user;
};

const getCurrentUser = async (userId) => {
  const key = String(userId);
  const cached = userCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.user;
  if (cached) userCache.delete(key);

  if (userRequests.has(key)) return userRequests.get(key);

  const request = User.findById(userId)
    .select("_id name email role approvalStatus")
    .lean()
    .then((user) => cacheUser(key, user))
    .finally(() => userRequests.delete(key));
  userRequests.set(key, request);
  return request;
};

export const invalidateAuthUserCache = (userId) => {
  if (userId) userCache.delete(String(userId));
};

export const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided. Please login first.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET not configured");
      return res.status(500).json({
        success: false,
        message: "Server configuration error",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const currentUser = await getCurrentUser(decoded.id);

    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists",
      });
    }

    if (currentUser.approvalStatus !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Account is not approved",
        status: currentUser.approvalStatus,
      });
    }

    req.user = {
      ...decoded,
      ...currentUser,
      id: currentUser._id.toString(),
    };
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);

    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please login again.",
      });
    }

    res.status(401).json({
      success: false,
      message: "Invalid or malformed token",
    });
  }
};
