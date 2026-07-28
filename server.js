import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { createServer } from "http";
import path from "path";

import { connectDB } from "./src/config/db.js";
import { cleanupOldNotifications } from "./src/utils/notificationCleanup.js";

import authRoutes from "./src/routes/auth.route.js";

import projectRoutes from "./src/routes/project.route.js";
import userRoutes from "./src/routes/user.routes.js";
import taskRoutes from "./src/routes/task.route.js";
import sprintRoutes from "./src/routes/sprint.route.js";
import storyRoutes from "./src/routes/story.route.js";

import bugRoutes from "./src/routes/bug.route.js";
import notificationRoutes from "./src/routes/notification.routes.js";
import userIssueRoutes from "./src/routes/userIssue.route.js";
import clientGroupRoutes from "./src/routes/clientGroup.route.js";
import logRoutes from "./src/routes/log.route.js";
import { apiResponseCache } from "./src/middleware/apiResponseCache.js";
import {
  apiAuditMiddleware,
  startDeploymentMonitor,
  stopDeploymentMonitor,
  writeAuditLog,
} from "./src/utils/auditLogger.js";

const processStartedAt = new Date();

dotenv.config();

const requiredEnvVars = ["MONGO_URI", "JWT_SECRET"];

requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
});

/* =========================================================
   ✅ OPTIONAL AZURE LOGIN CHECK
========================================================= */

const azureEnvVars = [
  "AZURE_AD_CLIENT_ID",
  "AZURE_AD_TENANT_ID",
  "AZURE_AD_CLIENT_SECRET",
  "AZURE_AD_REDIRECT_URI",
];

const missingAzureVars = azureEnvVars.filter((key) => !process.env[key]);

if (missingAzureVars.length > 0) {
  console.warn(`⚠️ Missing Azure AD vars: ${missingAzureVars.join(", ")}`);

  process.env.AZURE_AD_DISABLED = "true";
} else {
  console.log("✅ Azure AD configured");
}

/* =========================================================
   ✅ DATABASE CONNECTION
========================================================= */

const databaseConnection = connectDB();

/* =========================================================
   ✅ APP INITIALIZATION
========================================================= */

const app = express();
const httpServer = createServer(app);

app.set("trust proxy", 1);

/* =========================================================
   ✅ ENVIRONMENT / CLIENT URL
========================================================= */

const isProduction = process.env.NODE_ENV === "production";

const CLIENT_URL = isProduction
  ? process.env.CLIENT_URL
  : "http://localhost:5173";

const PORT = process.env.PORT || 5000;

/* =========================================================
   ✅ MIDDLEWARE
   Existing behavior unchanged
========================================================= */

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);

// Increase payload limit to avoid PayloadTooLargeError for large notification queries
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(apiAuditMiddleware);
app.use(apiResponseCache);

/* =========================================================
   ✅ STATIC FRONTEND BUILD
========================================================= */

const __dirname = path.resolve();
const clientDistPath = path.join(__dirname, "client", "dist");

const setFrontendCacheHeaders = (res, filePath) => {
  const fileName = path.basename(filePath);

  if (
    fileName === "index.html" ||
    fileName === "sw.js" ||
    fileName === "registerSW.js" ||
    fileName === "manifest.webmanifest"
  ) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    return;
  }

  if (filePath.includes(`${path.sep}assets${path.sep}`)) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return;
  }

  res.setHeader("Cache-Control", "public, max-age=3600");
};

app.use(
  express.static(clientDistPath, {
    setHeaders: setFrontendCacheHeaders,
  }),
);

/* =========================================================
   ✅ RATE LIMITING (Safe Enhancement)
   Limits abusive traffic without changing app logic.
========================================================= */

const createRateLimiter = ({ windowMs, max, message }) => {
  const clients = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const client = clients.get(key);

    if (!client || client.resetAt <= now) {
      clients.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });

      return next();
    }

    client.count += 1;

    if (client.count > max) {
      res.setHeader("Retry-After", Math.ceil((client.resetAt - now) / 1000));

      return res.status(429).json({
        message,
      });
    }

    return next();
  };
};

const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? 1000 : 5000,
  message: "Too many requests. Please wait a moment and try again.",
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message:
    "Too many authentication requests. Please wait a moment and try again.",
});

app.use("/api/auth", authLimiter);
app.use("/api", apiLimiter);

/* =========================================================
   ✅ API ROUTES
========================================================= */

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sprints", sprintRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/bugs", bugRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/user-issues", userIssueRoutes);
app.use("/api/client-groups", clientGroupRoutes);
app.use("/api/admin/logs", logRoutes);

/* =========================================================
   ✅ HEALTH CHECK ROUTE
========================================================= */

app.get("/api", (req, res) => {
  res.send("API is running...");
});

/* =========================================================
   ✅ FRONTEND REACT ROUTES SUPPORT
   Keeps SPA routing working exactly same
========================================================= */

app.get(/.*/, (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.sendFile(path.join(clientDistPath, "index.html"));
});
/* =========================================================
   ✅ SOCKET.IO INITIALIZATION
========================================================= */

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  },
});

/* Keep existing global access unchanged */
global.io = io;

/* =========================================================
   ✅ SOCKET AUTHENTICATION
========================================================= */

io.use((socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.headers.authorization?.split(" ")[1];

  if (!token) {
    return next(new Error("No token"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.user = decoded;
    socket.userId = decoded.id;

    next();
  } catch (error) {
    next(new Error("Invalid token"));
  }
});

/* =========================================================
   ✅ SOCKET CONNECTION EVENTS
========================================================= */

io.on("connection", (socket) => {
  console.log(`🔌 Connected: ${socket.userId}`);

  socket.join(`user_${socket.userId}`);

  socket.on("disconnect", () => {
    console.log(`❌ Disconnected: ${socket.userId}`);
  });
});

/* =========================================================
   ✅ GLOBAL ERROR HANDLER
========================================================= */

app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err);
  writeAuditLog({
    level: "error",
    type: "server",
    event: "unhandled_request_error",
    method: req.method,
    path: req.originalUrl?.split("?")[0],
    error: err,
  });

  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
  });
});

/* =========================================================
   ✅ START SERVER
========================================================= */

// Notification cleanup scheduler (fallback)
const cleanupIntervalMs = Number(
  process.env.NOTIFICATION_CLEANUP_INTERVAL_MS || 60 * 60 * 1000,
); // hourly

const startNotificationCleanupScheduler = () => {
  // Run immediately on boot
  cleanupOldNotifications().catch(() => {});

  setInterval(() => {
    cleanupOldNotifications().catch(() => {});
  }, cleanupIntervalMs);
};

httpServer.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the existing backend process or configure a different PORT.`,
    );
    process.exitCode = 1;
    return;
  }
  console.error("HTTP server failed to start:", error);
  process.exitCode = 1;
});

httpServer.listen(PORT, async () => {
  console.log("====================================");
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌍 Mode: ${process.env.NODE_ENV}`);
  console.log(`🔗 Client URL: ${CLIENT_URL}`);
  console.log("====================================");

  startNotificationCleanupScheduler();

  const connection = await databaseConnection;
  if (connection) {
    await startDeploymentMonitor({
      processStartedAt,
      readyAt: new Date(),
      port: PORT,
    }).catch((error) => {
      console.error("Deployment monitor failed to start:", error.message);
    });
  }
});

/* =========================================================
   ✅ GRACEFUL SHUTDOWN (Safe Enhancement)
   No existing functionality changed
========================================================= */

let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Server shutting down (${signal})...`);

  await stopDeploymentMonitor("stopped").catch((error) => {
    console.error("Deployment shutdown tracking failed:", error.message);
  });

  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
