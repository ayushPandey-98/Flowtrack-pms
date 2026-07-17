import { body, validationResult } from "express-validator";

const validRoles = ["ADMIN", "PM", "DEVELOPER", "QA", "BUSINESS_USER"];

export const validateRegister = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters"),

  body("email")
    .isString()
    .trim()
    .isEmail()
    .withMessage("Email must be a valid email address"),

  body("password")
    .isString()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  body("role")
    .optional()
    .isString()
    .custom((value) => validRoles.includes(value))
    .withMessage(`Role must be one of: ${validRoles.join(", ")}`),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: "Validation failed",
        errors: errors.array().map((e) => ({
          field: e.path,
          message: e.msg,
        })),
      });
    }
    return next();
  },
];

export const validateLogin = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters"),

  body("password")
    .isString()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: "Validation failed",
        errors: errors.array().map((e) => ({
          field: e.path,
          message: e.msg,
        })),
      });
    }
    return next();
  },
];

