import mongoose from "mongoose";
import { sendResponse } from "../utils/response.js";
import {
  getAvailableExams,
  evaluateExamSubmission,
  getAllStudentResults,
  getStudentExamResult,
} from "../services/student.service.js";

// View Exams - GET /api/student/exams
const viewExams = async (req, res) => {
  try {
    const studentId = req.user._id;
    const exams = await getAvailableExams(studentId);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { exams, count: exams.length },
    });
  } catch (err) {
    console.error("View exams error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

// Submit Exam - POST /api/student/exams/:examId/submit
const submitExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const { answers } = req.body;

    // Validate examId format
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    // Validate answers format
    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Answers array is required and cannot be empty"],
      });
    }

    const studentId = req.user._id;

    // Evaluate and submit exam
    const { resultAnnounceTime } = await evaluateExamSubmission(
      examId,
      studentId,
      answers
    );

    return sendResponse(res, {
      status: "success",
      statusCode: 201,
      data: {
        message: "Exam submitted successfully",
        resultAnnounceTime,
      },
    });
  } catch (err) {
    // Handle service errors
    if (
      err.message === "You have already submitted this exam" ||
      err.message === "All questions must be answered"
    ) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [err.message],
      });
    }

    if (err.message === "Exam not found") {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [err.message],
      });
    }

    // Handle MongoDB CastError (invalid ObjectId)
    if (err.name === "CastError" || err.message.includes("Cast to ObjectId")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    console.error("Submit exam error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

// Get Results - GET /api/student/results
const getResults = async (req, res) => {
  try {
    const studentId = req.user._id;
    const results = await getAllStudentResults(studentId);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { results, count: results.length },
    });
  } catch (err) {
    console.error("Get results error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

// Get Specific Exam Result - GET /api/student/exams/:examId/result
const getExamResult = async (req, res) => {
  try {
    const { examId } = req.params;
    const studentId = req.user._id;

    // Validate examId format
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    const result = await getStudentExamResult(studentId, examId);

    if (!result) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [
          "Result not found. Either you haven't taken this exam, or the result is not yet announced.",
        ],
      });
    }

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { result },
    });
  } catch (err) {
    // Handle MongoDB CastError (invalid ObjectId)
    if (err.name === "CastError" || err.message.includes("Cast to ObjectId")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }
    console.error("Get exam result error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

export default {
  viewExams,
  submitExam,
  getResults,
  getExamResult,
};
