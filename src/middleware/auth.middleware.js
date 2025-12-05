import jwt from "jsonwebtoken";
import { sendResponse } from "../utils/response.js";

// Authenticate user by JWT
const auth =
  (role = null) =>
  (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return sendResponse(res, {
          status: "error",
          statusCode: 401,
          errors: ["Unauthorized access."],
        });
      }

      const token = authHeader.split(" ")[1];

      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        return sendResponse(res, {
          status: "error",
          statusCode: 401,
          errors: ["Invalid or expired token"],
        });
      }

      // Attach user info to request
      req.user = {
        _id: payload.id,
        id: payload.id,
        role: payload.role,
        name: payload.name,
      };

      // Optional role-based check
      if (role && payload.role !== role) {
        return sendResponse(res, {
          status: "error",
          statusCode: 403,
          errors: ["You are not authorized to perform this action"],
        });
      }

      next();
    } catch (err) {
      console.error("Auth middleware error:", err);
      return sendResponse(res, {
        status: "error",
        statusCode: 500,
        errors: ["Authentication failed"],
      });
    }
  };

export default auth;
