import express from "express";
import Joi from "joi";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendResponse } from "../utils/response.js";
import { ROLES } from "../utils/constant.js";
import { sendEmail } from "../services/email.service.js";

const router = express.Router();

// Validation schemas
const registerSchema = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$"))
    .required()
    .messages({
      "string.pattern.base":
        "Password must be 8 characters long and include 1 uppercase, 1 lowercase, and 1 special character",
    }),
  role: Joi.string()
    .valid(...ROLES)
    .required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string()
    .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$"))
    .required()
    .messages({
      "string.pattern.base":
        "Password must be 8 characters long and include 1 uppercase, 1 lowercase, and 1 special character",
    }),
});

// Sign Up
router.post("/signUp", async (req, res) => {
  try {
    const { error } = registerSchema.validate(req.body);
    if (error)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });

    const { name, email, password, role } = req.body;

    // Check if email exists
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Email already exists"],
      });

    const user = new User({ name, email, password, role });
    await user.save();

    // Send welcome email via email service (non-blocking for success)
    try {
      await sendEmail({
        to: email,
        subject: "Welcome!",
        text: `Hello ${name}, welcome to our demo app! You registered as a ${role}.`,
      });
    } catch (emailErr) {
      console.error("Failed to send welcome email:", emailErr.message);
    }

    sendResponse(res, {
      status: "success",
      statusCode: 201,
      data: { message: "User registered successfully" },
    });
  } catch (err) {
    console.log(err);
    sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Server error"],
    });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { error } = loginSchema.validate(req.body);
    if (error)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid credentials"],
      });

    if (user.password !== password)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid credentials"],
      });

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET
    );

    sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: {
        accessToken: token,
        refreshToken,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.log(err);
    sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Server error"],
    });
  }
});

// Forgot password
router.post("/forgot-password", async (req, res) => {
  try {
    const { error } = forgotPasswordSchema.validate(req.body);
    if (error)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });

    const { email } = req.body;

    const user = await User.findOne({ email });

    // If user/email does not exist, do not pretend an email was sent
    if (!user) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: ["User with this email does not exist"],
      });
    }

    const resetToken = jwt.sign(
      { id: user._id },
      process.env.RESET_PASSWORD_SECRET || process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${resetToken}`;

    try {
      await sendEmail({
        to: email,
        subject: "Password reset",
        text: `You requested a password reset. Click the link to reset your password: ${resetUrl}`,
        html: `<p>You requested a password reset.</p><p>Click the link below to reset your password:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    } catch (emailErr) {
      console.error("Failed to send reset email:", emailErr.message);
    }

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { message: "Reset password email sent" },
    });
  } catch (err) {
    console.log(err);
    sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Server error"],
    });
  }
});

// Reset password
router.post("/reset-password", async (req, res) => {
  try {
    const { error } = resetPasswordSchema.validate(req.body);
    if (error)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });

    const { token, newPassword } = req.body;

    let payload;
    try {
      payload = jwt.verify(
        token,
        process.env.RESET_PASSWORD_SECRET || process.env.JWT_SECRET
      );
    } catch (e) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid or expired reset token"],
      });
    }

    const user = await User.findById(payload.id);
    if (!user)
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["User not found"],
      });

    user.password = newPassword;
    await user.save();

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { message: "Password reset successfully" },
    });
  } catch (err) {
    console.log(err);
    sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Server error"],
    });
  }
});

export default router;
