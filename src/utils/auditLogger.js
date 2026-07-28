import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import AuditLog from "../models/auditLogModel.js";

const MAX_MEMORY_LOGS = 1000;
const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CHANGE_ROLES = new Set(["ADMIN", "PM"]);
const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|contentBase64|accountKey|connectionString/i;
const logDirectory = path.resolve("logs");
const logFile = path.join(logDirectory, "audit.log");
const memoryLogs = [];

let activeDeploymentId = null;
let deploymentHeartbeat = null;
let auditFlushTimer = null;
const auditDatabaseQueue = [];

const cleanError = (error) => ({
  name: error?.name || "Error",
  message: String(error?.message || error || "Unknown error").slice(0, 1000),
  code: error?.code,
});

const sanitizeValue = (value, depth = 0) => {
  if (
    value == null ||
    typeof value === "boolean" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (depth >= 4) return "[Maximum depth reached]";
  if (typeof value === "string") {
    return value.length > 500 ? `${value.slice(0, 500)}...` : value;
  }
  if (Buffer.isBuffer(value)) return `[Binary data: ${value.length} bytes]`;
  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 50)
        .map(([key, item]) => [
          key,
          SENSITIVE_KEY_PATTERN.test(key)
            ? "[REDACTED]"
            : sanitizeValue(item, depth + 1),
        ]),
    );
  }
  return String(value);
};

const firstValue = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== "");

const requestIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"]?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  const address = req.socket?.remoteAddress || req.ip || "";
  const port = req.socket?.remotePort;
  return port ? `${address}:${port}` : address;
};

const requestRoute = (req, requestPath) => {
  const routePath = req.route?.path;
  if (!routePath) return requestPath;
  if (routePath instanceof RegExp) return routePath.toString();
  const base = req.baseUrl || "";
  return `${base}${routePath}`.replace(/\/+/g, "/") || requestPath;
};

const requestId = (req) =>
  String(
    firstValue(
      req.headers["x-request-id"],
      req.headers["x-correlation-id"],
      req.headers["traceparent"],
      "",
    ),
  ).slice(0, 200);

const requestResourceFields = (req) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const params = req.params || {};
  const query = req.query || {};
  const requestPath = req.originalUrl.split("?")[0];
  const projectId = firstValue(
    body.projectId,
    body.project?._id,
    body.project?.id,
    params.projectId,
    requestPath.includes("/projects/") ? params.id : undefined,
    query.projectId,
    "",
  );
  return {
    orgId: String(firstValue(body.orgId, req.user?.orgId, "") || ""),
    projectId: String(projectId || ""),
    projectName: String(
      firstValue(
        body.projectName,
        body.project?.name,
        requestPath.endsWith("/projects") ? body.name : undefined,
        "",
      ) || "",
    ).slice(0, 300),
    ticketNo: String(
      firstValue(
        body.ticketNo,
        body.rootTicketNo,
        body.ticket?.ticketNo,
        params.ticketNo,
        query.ticketNo,
        "",
      ) || "",
    ).slice(0, 150),
  };
};

const normalizeLogForDatabase = (log) => {
  const normalized = { ...log };
  delete normalized.timestamp;
  if (normalized.actorId && !mongoose.isValidObjectId(normalized.actorId)) {
    delete normalized.actorId;
  }
  return normalized;
};

const flushAuditDatabaseQueue = async () => {
  if (auditFlushTimer) clearTimeout(auditFlushTimer);
  auditFlushTimer = null;
  if (mongoose.connection.readyState !== 1 || auditDatabaseQueue.length === 0) {
    return;
  }

  const batch = auditDatabaseQueue.splice(0, 100);
  try {
    await AuditLog.insertMany(batch, { ordered: false });
  } catch (error) {
    console.error("Audit database batch write failed:", error.message);
  }

  if (auditDatabaseQueue.length > 0) {
    auditFlushTimer = setTimeout(flushAuditDatabaseQueue, 100);
    auditFlushTimer.unref?.();
  }
};

const persistToDatabase = (log) => {
  if (mongoose.connection.readyState !== 1) return;
  auditDatabaseQueue.push(normalizeLogForDatabase(log));
  if (auditDatabaseQueue.length >= 50) {
    void flushAuditDatabaseQueue();
    return;
  }
  if (!auditFlushTimer) {
    auditFlushTimer = setTimeout(flushAuditDatabaseQueue, 250);
    auditFlushTimer.unref?.();
  }
};

const persistToFile = (log) => {
  fs.promises
    .mkdir(logDirectory, { recursive: true })
    .then(() => fs.promises.appendFile(logFile, `${JSON.stringify(log)}\n`))
    .catch((error) =>
      console.error("Audit fallback file write failed:", error.message),
    );
};

export const writeAuditLog = (entry) => {
  const log = {
    timestamp: new Date().toISOString(),
    level: entry.level || "info",
    type: entry.type || "audit",
    ...entry,
  };
  if (log.error instanceof Error) log.error = cleanError(log.error);

  memoryLogs.push(log);
  if (memoryLogs.length > MAX_MEMORY_LOGS) memoryLogs.shift();
  persistToDatabase(log);
  persistToFile(log);
  return log;
};

export const apiAuditMiddleware = (req, res, next) => {
  if (!req.originalUrl.startsWith("/api")) return next();

  const startedAt = Date.now();
  res.on("finish", () => {
    const method = req.method.toUpperCase();
    const pathName = req.originalUrl.split("?")[0];
    const actorRole = req.user?.role?.toUpperCase() || "";
    const success = res.statusCode >= 200 && res.statusCode < 400;
    const isTrackedChange =
      MUTATION_METHODS.has(method) && CHANGE_ROLES.has(actorRole);
    const body =
      req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? req.body
        : {};
    const resourceFields = requestResourceFields(req);
    const common = {
      action: `${method} ${pathName}`,
      method,
      path: pathName,
      route: requestRoute(req, pathName),
      statusCode: res.statusCode,
      success,
      durationMs: Date.now() - startedAt,
      cacheStatus: String(res.getHeader("X-FlowTrack-Cache") || "BYPASS"),
      actorId: req.user?.id,
      actorName: req.user?.name || "",
      actorEmail: req.user?.email || "",
      actorRole,
      ip: requestIp(req),
      userAgent: req.get("user-agent") || "",
      requestId: requestId(req),
      bodyKeys: Object.keys(body).filter(
        (key) => !SENSITIVE_KEY_PATTERN.test(key),
      ),
      queryKeys: Object.keys(req.query || {}),
      metadata: {
        referer: req.get("referer") || "",
        origin: req.get("origin") || "",
        contentType: req.get("content-type") || "",
      },
      ...resourceFields,
    };

    writeAuditLog({
      type: "api",
      level:
        res.statusCode >= 500
          ? "error"
          : res.statusCode >= 400
            ? "warn"
            : "info",
      ...common,
    });

    if (isTrackedChange) {
      writeAuditLog({
        type: "change",
        level:
          res.statusCode >= 500
            ? "error"
            : res.statusCode >= 400
              ? "warn"
              : "info",
        event: "privileged_change",
        changes:
          method === "DELETE"
            ? { deletedResource: pathName.split("/").at(-1) }
            : sanitizeValue(req.body),
        ...common,
      });
    }
  });
  next();
};

const readFileFallback = async () => {
  try {
    const contents = await fs.promises.readFile(logFile, "utf8");
    return contents
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [...memoryLogs];
  }
};

export const readAuditLogs = async ({
  limit = 200,
  type,
  level,
  statusCode,
}) => {
  if (mongoose.connection.readyState === 1) {
    const query = {};
    if (type) query.type = type;
    if (level) query.level = level;
    if (statusCode) query.statusCode = Number(statusCode);
    return AuditLog.find(query).sort({ createdAt: -1 }).limit(limit).lean();
  }

  let logs = await readFileFallback();
  if (type) logs = logs.filter((log) => log.type === type);
  if (level) logs = logs.filter((log) => log.level === level);
  if (statusCode) {
    logs = logs.filter((log) => Number(log.statusCode) === Number(statusCode));
  }
  return logs.slice(-limit).reverse();
};

const deploymentProvider = () => {
  if (
    process.env.WEBSITE_SITE_NAME ||
    process.env.WEBSITE_INSTANCE_ID ||
    process.env.AZURE_HTTP_USER_AGENT
  ) {
    return "azure";
  }
  if (process.env.RENDER) return "render";
  if (process.env.VERCEL) return "vercel";
  return process.env.DEPLOYMENT_PROVIDER || "local";
};

export const startDeploymentMonitor = async ({
  processStartedAt,
  readyAt,
  port,
}) => {
  if (mongoose.connection.readyState !== 1) return null;

  const previous = await AuditLog.findOne({
    type: "deployment",
    "deployment.status": { $in: ["running", "stopped"] },
  })
    .sort({ createdAt: -1 })
    .lean();
  const previousLastSeen =
    previous?.deployment?.stoppedAt ||
    previous?.deployment?.lastHeartbeatAt ||
    previous?.deployment?.readyAt;
  const downtimeMs = previousLastSeen
    ? Math.max(
        0,
        processStartedAt.getTime() - new Date(previousLastSeen).getTime(),
      )
    : 0;

  activeDeploymentId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const provider = deploymentProvider();
  const version =
    process.env.DEPLOYMENT_VERSION ||
    process.env.BUILD_BUILDID ||
    process.env.RELEASE_RELEASEID ||
    process.env.WEBSITE_INSTANCE_ID ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.npm_package_version ||
    "development";
  const configuredDeployedAt =
    process.env.AZURE_DEPLOYED_AT ||
    process.env.DEPLOYED_AT ||
    process.env.BUILD_FINISH_TIME;
  const deployedAt =
    configuredDeployedAt && !Number.isNaN(Date.parse(configuredDeployedAt))
      ? new Date(configuredDeployedAt)
      : readyAt;

  const deploymentLog = await AuditLog.create({
    level: "info",
    type: "deployment",
    event: "deployment_started",
    action: "DEPLOY application",
    success: true,
    deployment: {
      deploymentId: activeDeploymentId,
      provider,
      siteName:
        process.env.WEBSITE_SITE_NAME ||
        process.env.AZURE_SITE_NAME ||
        process.env.RENDER_SERVICE_NAME ||
        "",
      version: String(version).slice(0, 100),
      environment: process.env.NODE_ENV || "development",
      status: "running",
      deployedAt,
      startedAt: processStartedAt,
      readyAt,
      lastHeartbeatAt: readyAt,
      startupDurationMs: readyAt.getTime() - processStartedAt.getTime(),
      downtimeMs,
      port: Number(port),
      host:
        process.env.WEBSITE_HOSTNAME ||
        process.env.RENDER_EXTERNAL_HOSTNAME ||
        process.env.HOSTNAME,
    },
  });

  deploymentHeartbeat = setInterval(() => {
    AuditLog.updateOne(
      {
        type: "deployment",
        "deployment.deploymentId": activeDeploymentId,
      },
      { $set: { "deployment.lastHeartbeatAt": new Date() } },
    ).catch((error) =>
      console.error("Deployment heartbeat failed:", error.message),
    );
  }, 30000);
  deploymentHeartbeat.unref?.();
  return deploymentLog.toObject();
};

export const stopDeploymentMonitor = async (status = "stopped") => {
  await flushAuditDatabaseQueue();
  if (deploymentHeartbeat) clearInterval(deploymentHeartbeat);
  deploymentHeartbeat = null;
  if (!activeDeploymentId || mongoose.connection.readyState !== 1) return;
  await AuditLog.updateOne(
    {
      type: "deployment",
      "deployment.deploymentId": activeDeploymentId,
    },
    {
      $set: {
        "deployment.status": status,
        "deployment.stoppedAt": new Date(),
        "deployment.lastHeartbeatAt": new Date(),
      },
    },
  );
};

export const getDeploymentSummary = async () => {
  if (mongoose.connection.readyState !== 1) {
    return { current: null, history: [], trackingAvailable: false };
  }
  const deployments = await AuditLog.find({ type: "deployment" })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  return {
    current: deployments[0]?.deployment || null,
    production:
      deployments.find((item) => item.deployment?.environment === "production")
        ?.deployment || null,
    azure:
      deployments.find((item) => item.deployment?.provider === "azure")
        ?.deployment || null,
    history: deployments.map((item) => item.deployment),
    trackingAvailable: true,
  };
};
