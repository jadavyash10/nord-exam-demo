import express from "express";
import auth from "../middleware/auth.middleware.js";
import studentController from "../controllers/student.controller.js";

const router = express.Router();

// View Exams - GET /api/student/exams
router.get("/exams", auth("student"), studentController.viewExams);

// Submit Exam - POST /api/student/exams/:examId/submit
router.post(
  "/exams/:examId/submit",
  auth("student"),
  studentController.submitExam
);

// Get Results - GET /api/student/results
router.get("/results", auth("student"), studentController.getResults);

// Get Specific Exam Result - GET /api/student/exams/:examId/result
router.get(
  "/exams/:examId/result",
  auth("student"),
  studentController.getExamResult
);

export default router;

