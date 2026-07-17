import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: "No token provided. Please login first." 
      });
    }

    // ✅ Verify JWT_SECRET is configured
    if (!process.env.JWT_SECRET) {
      console.error("❌ JWT_SECRET not configured");
      return res.status(500).json({ 
        success: false,
        message: "Server configuration error" 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // JWT proves the session identity, but roles can change while the token is
    // still valid. Always authorize with the current MongoDB user record.
    const currentUser = await User.findById(decoded.id)
      .select("_id name email role approvalStatus")
      .lean();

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
        message: "Token expired. Please login again." 
      });
    }

    res.status(401).json({ 
      success: false,
      message: "Invalid or malformed token" 
    });
  }
};
