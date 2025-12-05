import mongoose from "mongoose";
import { sendResponse } from "../utils/response.js";
import {
  createExamSchema,
  updateExamSchema,
} from "../validations/exam.validation.js";
import {
  createExam as createExamService,
  getAllExamsByTeacher,
  updateExam as updateExamService,
  deleteExam as deleteExamService,
} from "../services/exam.service.js";

const createExam = async (req, res) => {
  try {
    // Validate input
    const { error, value } = createExamSchema.validate(req.body);
    if (error) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });
    }

    // call service
    const exam = await createExamService({
      ...value,
      createdBy: req.user._id,
    });

    return sendResponse(res, {
      status: "success",
      statusCode: 201,
      data: { message: "Exam created successfully", exam },
    });
  } catch (err) {
    // Handle duplicate subject name error
    if (err.message.includes("Already exam created")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [err.message],
      });
    }
    console.error("Create exam error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

const getAllExams = async (req, res) => {
  try {
    const exams = await getAllExamsByTeacher(req.user._id);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { exams, count: exams.length },
    });
  } catch (err) {
    console.error("Get all exams error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

const updateExam = async (req, res) => {
  try {
    const { examId } = req.params;

    // Validate examId format
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    // Validate input
    const { error, value } = updateExamSchema.validate(req.body);
    if (error) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [error.details[0].message],
      });
    }

    // Call service
    const exam = await updateExamService(examId, req.user._id, value);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { message: "Exam updated successfully", exam },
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
    // Handle exam not found or permission errors
    if (err.message.includes("not found") || err.message.includes("permission")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [err.message],
      });
    }
    // Handle question not found errors
    if (err.message.includes("Question with ID") && err.message.includes("not found in this exam")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [err.message],
      });
    }
    // Handle duplicate subject name
    if (err.message.includes("Already exam created")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: [err.message],
      });
    }
    console.error("Update exam error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

const deleteExam = async (req, res) => {
  try {
    const { examId } = req.params;

    // Validate examId format
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      return sendResponse(res, {
        status: "error",
        statusCode: 400,
        errors: ["Invalid exam ID format"],
      });
    }

    // Call service
    await deleteExamService(examId, req.user._id);

    return sendResponse(res, {
      status: "success",
      statusCode: 200,
      data: { message: "Exam deleted successfully" },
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
    // Handle exam not found or permission errors
    if (err.message.includes("not found") || err.message.includes("permission")) {
      return sendResponse(res, {
        status: "error",
        statusCode: 404,
        errors: [err.message],
      });
    }
    console.error("Delete exam error:", err);
    return sendResponse(res, {
      status: "error",
      statusCode: 500,
      errors: ["Something went wrong"],
    });
  }
};

export default {
  createExam,
  getAllExams,
  updateExam,
  deleteExam,
};
