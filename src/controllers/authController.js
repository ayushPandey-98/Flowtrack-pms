import User from "../models/userModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const BCRYPT_ROUNDS = 12;
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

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

    const { isTrustedDomain, getAutoApprovalDetails } =
      await import("../utils/domainHelper.js");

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

export const login = async (req, res) => {
  const { name, password } = req.body;

  try {
    const user = await User.findOne({ name }).lean();

    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    const passwordIsHashed = BCRYPT_HASH_PATTERN.test(user.password);
    const passwordMatches = passwordIsHashed
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!passwordMatches) {
      return res.status(400).json({
        message: "Invalid password",
      });
    }

    // Transparently migrate a verified legacy plaintext password to bcrypt.
    if (!passwordIsHashed) {
      const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await User.updateOne(
        { _id: user._id, password: user.password },
        { $set: { password: hashedPassword } },
      );
    }

    // Check approval status
    if (user.approvalStatus !== "Approved") {
      return res.status(403).json({
        message: "Account not approved yet.",
        status: user.approvalStatus,
        email: user.email,
        redirect: user.approvalStatus === "Rejected" ? "/rejected" : "/waiting",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET || "secret",
      {
        expiresIn: "7d",
      },
    );

    delete user.password;

    return res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      error: error.message,
    });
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
