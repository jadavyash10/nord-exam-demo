import Joi from "joi";
import { ROLES } from "../utils/constant.js";

export const registerSchema = Joi.object({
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

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string()
    .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$"))
    .required()
    .messages({
      "string.pattern.base":
        "Password must be 8 characters long and include 1 uppercase, 1 lowercase, and 1 special character",
    }),
});
