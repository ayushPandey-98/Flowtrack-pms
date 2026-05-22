// // RBAC Middleware - Check if user has required roles
// export const allowRoles = (...roles) => {
//   return (req, res, next) => {
//     if (!req.user) {
//       return res.status(401).json({ 
//         success: false,
//         message: "User not authenticated" 
//       });
//     }

//     if (!roles.includes(req.user.role)) {
//       return res.status(403).json({ 
//         success: false,
//         message: `Access denied. Required role(s): ${roles.join(", ")}. Your role: ${req.user.role}` 
//       });
//     }

//     next();
//   };
// };

// new code 🎉🎉


// RBAC Middleware - Check if user has required roles
export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    // normalize user role
    const userRole = req.user.role
      ?.toString()
      ?.trim()
      ?.toUpperCase();

    // normalize allowed roles
    const normalizedRoles = roles.map((role) =>
      role.toString().trim().toUpperCase(),
    );

    console.log("USER ROLE:", userRole);
    console.log("ALLOWED ROLES:", normalizedRoles);

    if (!normalizedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${normalizedRoles.join(
          ", ",
        )}. Your role: ${userRole}`,
      });
    }

    next();
  };
};