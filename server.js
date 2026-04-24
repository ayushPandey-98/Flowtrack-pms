// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import jwt from "jsonwebtoken";
// import { Server } from "socket.io";
// import { createServer } from "http";
// import path from "path";

// import { connectDB } from "./src/config/db.js";

// import authRoutes from "./src/routes/auth.route.js";
// import projectRoutes from "./src/routes/project.route.js";
// import userRoutes from "./src/routes/user.routes.js";
// import taskRoutes from "./src/routes/task.route.js";
// import sprintRoutes from "./src/routes/sprint.route.js";
// import bugRoutes from "./src/routes/bug.route.js";
// import notificationRoutes from "./src/routes/notification.routes.js";

// dotenv.config();



// // ======================================================
// // ✅ ENV CHECK
// // ======================================================
// const requiredEnvVars = ["MONGO_URI", "JWT_SECRET"];

// requiredEnvVars.forEach((envVar) => {
//   if (!process.env[envVar]) {
//     console.error(`❌ Missing required environment variable: ${envVar}`);
//     process.exit(1);
//   }
// });

// // Optional Azure AD Login
// const azureEnvVars = [
//   "AZURE_AD_CLIENT_ID",
//   "AZURE_AD_TENANT_ID",
//   "AZURE_AD_CLIENT_SECRET",
//   "AZURE_AD_REDIRECT_URI",
// ];

// const missingAzureVars = azureEnvVars.filter(
//   (key) => !process.env[key]
// );

// if (missingAzureVars.length > 0) {
//   console.warn(
//     `⚠️ Missing Azure AD vars: ${missingAzureVars.join(", ")}`
//   );
//   process.env.AZURE_AD_DISABLED = "true";
// } else {
//   console.log("✅ Azure AD configured");
// }



// // ======================================================
// // ✅ CONNECT DB
// // ======================================================
// connectDB();



// // ======================================================
// // ✅ APP INIT
// // ======================================================
// const app = express();
// const httpServer = createServer(app);

// app.set("trust proxy", 1);



// // ======================================================
// // ✅ DYNAMIC URL DETECT
// // ======================================================
// const isProduction = process.env.NODE_ENV === "production";

// const CLIENT_URL = isProduction
//   ? process.env.CLIENT_URL 
//   : "http://localhost:5173";




// // ======================================================
// // ✅ MIDDLEWARE
// // ======================================================
// app.use(
//   cors({
//     origin: CLIENT_URL,
//     credentials: true,
//   })
// );

// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// const __dirname = path.resolve();

// app.use(express.static(path.join(__dirname, "client", "dist")));


// // ======================================================
// // ✅ API ROUTES
// // ======================================================
// app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
// app.use("/api/projects", projectRoutes);
// app.use("/api/tasks", taskRoutes);
// app.use("/api/sprints", sprintRoutes);
// app.use("/api/bugs", bugRoutes);
// app.use("/api/notifications", notificationRoutes);



// // ======================================================
// // ✅ HEALTH ROUTE
// // ======================================================
// app.get("/api", (req, res) => {
//   res.send("API is running...");
// });



// // ======================================================
// // ✅ FRONTEND BUILD SERVE
// // ======================================================

// // app.get("*", (req, res) => {
// //   res.sendFile(path.join(__dirname, "client", "dist", "index.html"));
// // });

// app.get(/.*/, (req, res) => {
//   res.sendFile(path.join(__dirname, "client", "dist", "index.html"));
// });


// // ======================================================
// // ✅ SOCKET.IO
// // ======================================================
// const io = new Server(httpServer, {
//   cors: {
//     origin: CLIENT_URL,
//     methods: ["GET", "POST","PUT", "DELETE", "PATCH"],
//     credentials: true,
//   },
// });

// global.io = io;



// // ======================================================
// // ✅ SOCKET AUTH
// // ======================================================
// io.use((socket, next) => {
//   const token =
//     socket.handshake.auth?.token ||
//     socket.handshake.headers.authorization?.split(" ")[1];

//   if (!token) {
//     return next(new Error("No token"));
//   }

//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);

//     socket.user = decoded;
//     socket.userId = decoded.id;

//     next();
//   } catch (error) {
//     next(new Error("Invalid token"));
//   }
// });



// // ======================================================
// // ✅ SOCKET CONNECT
// // ======================================================
// io.on("connection", (socket) => {
//   console.log(`🔌 Connected: ${socket.userId}`);

//   socket.join(`user_${socket.userId}`);

//   socket.on("disconnect", () => {
//     console.log(`❌ Disconnected: ${socket.userId}`);
//   });
// });



// // ======================================================
// // ✅ ERROR HANDLER
// // ======================================================
// app.use((err, req, res, next) => {
//   console.error("❌ Server Error:", err);

//   res.status(err.status || 500).json({
//     message: err.message || "Internal Server Error",
//   });
// });



// // ======================================================
// // ✅ START SERVER
// // ======================================================
// const PORT = process.env.PORT || 5000;

// httpServer.listen(PORT, () => {
//   console.log(`🚀 Server running on port ${PORT}`);
//   console.log(`🌍 Mode: ${process.env.NODE_ENV}`);
// });


 import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { createServer } from "http";
import path from "path";

import { connectDB } from "./src/config/db.js";

import authRoutes from "./src/routes/auth.route.js";
import projectRoutes from "./src/routes/project.route.js";
import userRoutes from "./src/routes/user.routes.js";
import taskRoutes from "./src/routes/task.route.js";
import sprintRoutes from "./src/routes/sprint.route.js";
import bugRoutes from "./src/routes/bug.route.js";
import notificationRoutes from "./src/routes/notification.routes.js";

dotenv.config();

/* =========================================================
   ✅ ENVIRONMENT VALIDATION
   Keeps all existing functionality unchanged
========================================================= */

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

const missingAzureVars = azureEnvVars.filter(
  (key) => !process.env[key]
);

if (missingAzureVars.length > 0) {
  console.warn(
    `⚠️ Missing Azure AD vars: ${missingAzureVars.join(", ")}`
  );

  process.env.AZURE_AD_DISABLED = "true";
} else {
  console.log("✅ Azure AD configured");
}

/* =========================================================
   ✅ DATABASE CONNECTION
========================================================= */

connectDB();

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
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================================================
   ✅ STATIC FRONTEND BUILD
========================================================= */

const __dirname = path.resolve();

app.use(express.static(path.join(__dirname, "client", "dist")));

/* =========================================================
   ✅ API ROUTES
========================================================= */

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sprints", sprintRoutes);
app.use("/api/bugs", bugRoutes);
app.use("/api/notifications", notificationRoutes);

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
  res.sendFile(path.join(__dirname, "client", "dist", "index.html"));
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

  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
  });
});

/* =========================================================
   ✅ START SERVER
========================================================= */

httpServer.listen(PORT, () => {
  console.log("====================================");
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌍 Mode: ${process.env.NODE_ENV}`);
  console.log(`🔗 Client URL: ${CLIENT_URL}`);
  console.log("====================================");
});

/* =========================================================
   ✅ GRACEFUL SHUTDOWN (Safe Enhancement)
   No existing functionality changed
========================================================= */

process.on("SIGINT", () => {
  console.log("🛑 Server shutting down...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("🛑 Server terminated...");
  process.exit(0);
});