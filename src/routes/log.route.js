import express from "express";
import mongoose from "mongoose";
import { protect } from "../middleware/authmiddleware.js";
import { allowRoles } from "../middleware/rolemiddleware.js";
import { getDeploymentSummary, readAuditLogs } from "../utils/auditLogger.js";

const router = express.Router();

router.get("/", protect, allowRoles("ADMIN"), async (req, res) => {
  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 2000)
    : 500;
  const databaseStates = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  const [logs, deployment] = await Promise.all([
    readAuditLogs({
      limit,
      type: req.query.type,
      level: req.query.level,
      statusCode: req.query.statusCode,
    }),
    getDeploymentSummary(),
  ]);

  const apiLogs = logs.filter((log) => log.type === "api");
  const successfulApis = apiLogs.filter(
    (log) => Number(log.statusCode) < 400,
  ).length;
  const failedApis = apiLogs.filter(
    (log) => Number(log.statusCode) >= 500,
  ).length;
  const adminPmChanges = logs.filter((log) => log.type === "change").length;

  res.setHeader("Cache-Control", "no-store");
  res.json({
    success: true,
    generatedAt: new Date().toISOString(),
    storage: mongoose.connection.readyState === 1 ? "mongodb" : "file_fallback",
    services: {
      database: databaseStates[mongoose.connection.readyState] || "unknown",
      azureBlobStorage:
        (process.env.STORAGE_CONNECTION_STRING ||
          process.env.CUSTOMCONNSTR_STORAGE_CONNECTION_STRING ||
          process.env.AZURE_STORAGE_CONNECTION_STRING ||
          (process.env.STORAGE_ACCOUNT_NAME && process.env.STORAGE_ACCOUNT_KEY)) &&
        process.env.STORAGE_CONTAINER_NAME
          ? "configured"
          : "not_configured",
    },
    summary: {
      totalRecords: logs.length,
      apiCalls: apiLogs.length,
      successfulApis,
      failedApis,
      adminPmChanges,
    },
    deployment,
    filters: {
      limit,
      type: req.query.type || null,
      level: req.query.level || null,
      statusCode: req.query.statusCode || null,
    },
    count: logs.length,
    logs,
  });
});

export default router;
