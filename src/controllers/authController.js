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

// LOGIN - Check approval status
// export const login = async (req, res) => {
//   const { name, password } = req.body;

//   try {
//     const user = await User.findOne({ name }).lean();

//     if (!user) {
//       return res.status(400).json({ message: "User not found" });
//     }

//     const passwordMatches = await bcrypt.compare(password, user.password);
//     if (!passwordMatches) {
//       return res.status(400).json({ message: "Invalid password" });
//     }

//     // 🔐 Check approval status
//     if (user.approvalStatus !== "Approved") {
//       return res.status(403).json({
//         message: "Account not approved yet.",
//         status: user.approvalStatus,
//         email: user.email,
//         redirect: user.approvalStatus === "Rejected" ? "/rejected" : "/waiting",
//       });
//     }

//     const token = jwt.sign(
//       { id: user._id, role: user.role },
//       process.env.JWT_SECRET || "secret",
//       { expiresIn: "7d" },
//     );

//     delete user.password;

//     res.json({
//       message: "Login successful",
//       token,
//       user,
//     });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// };

export const login = async (req, res) => {
  const { name, password } = req.body;

  console.log("========== LOGIN REQUEST ==========");
  console.log("Username:", name);
  console.log("Time:", new Date().toISOString());

  try {
    console.log("🔍 Searching for user...");

    const user = await User.findOne({ name }).lean();

    if (!user) {
      console.log("❌ User not found:", name);
      return res.status(400).json({
        message: "User not found",
      });
    }

    console.log("✅ User found");
    console.log("User ID:", user._id);
    console.log("Role:", user.role);
    console.log("Approval Status:", user.approvalStatus);

    console.log("🔐 Comparing password...");
    const passwordIsHashed = BCRYPT_HASH_PATTERN.test(user.password);
    const passwordMatches = passwordIsHashed
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!passwordMatches) {
      console.log("❌ Invalid password for:", name);
      return res.status(400).json({
        message: "Invalid password",
      });
    }

    console.log("✅ Password matched");

    // Transparently migrate a verified legacy plaintext password to bcrypt.
    if (!passwordIsHashed) {
      const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await User.updateOne(
        { _id: user._id, password: user.password },
        { $set: { password: hashedPassword } },
      );
      console.log("Legacy password upgraded to bcrypt");
    }

    // Check approval status
    if (user.approvalStatus !== "Approved") {
      console.log(`⛔ Login blocked. Approval Status: ${user.approvalStatus}`);

      return res.status(403).json({
        message: "Account not approved yet.",
        status: user.approvalStatus,
        email: user.email,
        redirect: user.approvalStatus === "Rejected" ? "/rejected" : "/waiting",
      });
    }

    console.log("🎫 Generating JWT token...");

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

    console.log("✅ Token generated successfully");

    delete user.password;

    console.log("✅ Login successful");
    console.log({
      id: user._id,
      name: user.name,
      role: user.role,
      approvalStatus: user.approvalStatus,
    });

    console.log("===================================");

    return res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    console.error("❌ LOGIN ERROR");
    console.error(error);
    console.error(error.stack);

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
