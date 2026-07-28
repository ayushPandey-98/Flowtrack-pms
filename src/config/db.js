import mongoose from "mongoose";
import { writeAuditLog } from "../utils/auditLogger.js";

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    writeAuditLog({
      type: "database",
      event: "database_connected",
      host: conn.connection.host,
    });
    return conn;
  } catch (error) {
    console.error(`❌ DB Error: ${error.message}`);
    writeAuditLog({
      level: "error",
      type: "database",
      event: "database_connection_failed",
      error,
    });
    return null;
  }
};
