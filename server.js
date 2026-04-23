import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { createServer } from "http";
import { connectDB } from "./src/config/db.js";

import authRoutes from "./src/routes/auth.route.js";
import projectRoutes from "./src/routes/project.route.js";
import userRoutes from "./src/routes/user.routes.js";
import taskRoutes from "./src/routes/task.route.js";
import sprintRoutes from "./src/routes/sprint.route.js";
import bugRoutes from "./src/routes/bug.route.js";
import notificationRoutes from "./src/routes/notification.routes.js";
dotenv.config();

// ✅ Check required environment variables
const requiredEnvVars = ["MONGO_URI", "JWT_SECRET"];
requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
});

// 🔧 Optional: Check Azure AD env vars (for MS login)
const azureEnvVars = [
  "AZURE_AD_CLIENT_ID",
  "AZURE_AD_TENANT_ID", 
  "AZURE_AD_CLIENT_SECRET",
  "AZURE_AD_REDIRECT_URI"
];
const missingAzureVars = azureEnvVars.filter(varName => !process.env[varName]);
if (missingAzureVars.length > 0) {
  console.warn(`⚠️  Missing Azure AD vars: [${missingAzureVars.join(', ')}]`);
  console.warn(`   → Azure AD login DISABLED. Copy .env.example → .env`);
  console.warn(`   → Local email/password login works fine!`);
  process.env.AZURE_AD_DISABLED = 'true';
} else {
  console.log('✅ Azure AD configured');
}

// connect database
connectDB();

const app = express();

// middleware
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

// routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sprints", sprintRoutes);
app.use("/api/bugs", bugRoutes);
app.use("/api/notifications", notificationRoutes);

// test route
app.get("/", (req, res) => {
  res.send("API is running...");
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handler middleware
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);
  res.status(err.status || 500).json({ 
    error: err.message || "Internal server error" 
  });
});

// ⚡ Socket.io Setup
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Global io instance for notifications
global.io = io;

// 🔐 Socket JWT auth
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
  
  if (!token) return next(new Error('Authentication error: No token'));
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    socket.userId = decoded.id;
    next();
  } catch (err) {
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.userId}`);
  
  // Join user room for targeted notifications
  socket.join(`user_${socket.userId}`);
  
  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.userId}`);
  });
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`🚀 Server + Socket.io running on port ${PORT}`);
  console.log(`📡 Socket namespace: /, origin: http://localhost:5173`);
});

