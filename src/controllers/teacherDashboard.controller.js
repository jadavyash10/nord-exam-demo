import mongoose from "mongoose";
import { sendResponse } from "../utils/response.js";
import {
  getAllStudents as getAllStudentsService,
  getExamAttendees as getExamAttendeesService,
} from "../services/teacherDashboard.service.js";

/**
 * GET /api/teacher/students
 * List all students with pagination
 */
const listAllStudents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // Validate pagination parameters
    if (page < 1 || limit < 1) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Page and limit must be positive numbers"],
      });
    }

    const result = await getAllStudentsService(page, limit);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: result,
    });
  } catch (err) {
    console.error("List all students error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

/**
 * GET /api/teacher/exams/:examId/students
 * View exam attendees (who attempted the exam)
 */
const getExamAttendees = async (req, res) => {
  try {
    const { examId } = req.params;
    const teacherId = req.user._id;

    // Validate examId format
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    const attendees = await getExamAttendeesService(examId, teacherId);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { attendees, count: attendees.length },
    });
  } catch (err) {
    // Handle exam not found or permission errors
    if (
      err.message.includes("not found") ||
      err.message.includes("permission")
    ) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [err.message],
      });
    }
    // Handle invalid ID format
    if (err.message.includes("Invalid exam ID format")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [err.message],
      });
    }
    console.error("Get exam attendees error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

export default {
  listAllStudents,
  getExamAttendees,
};

