import express from "express";
import {
  signUp,
  login,
  forgotPassword,
  resetPassword,
} from "../controllers/index.js";

const router = express.Router();

// Sign Up
router.post("/signUp", signUp);

// Login
router.post("/login", login);

// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password", resetPassword);

export default router;
