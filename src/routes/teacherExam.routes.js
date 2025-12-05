import express from "express";
import auth from "../middleware/auth.middleware.js";
import teacherExamController from "../controllers/teacherExam.controller.js";
import teacherDashboardController from "../controllers/teacherDashboard.controller.js";

const router = express.Router();

// Exam CRUD routes
router.post("/exams", auth("teacher"), teacherExamController.createExam);
router.get("/exams", auth("teacher"), teacherExamController.getAllExams);
router.put("/exams/:examId", auth("teacher"), teacherExamController.updateExam);
router.delete(
  "/exams/:examId",
  auth("teacher"),
  teacherExamController.deleteExam
);

// Teacher Dashboard routes
router.get(
  "/students",
  auth("teacher"),
  teacherDashboardController.listAllStudents
);
router.get(
  "/exams/:examId/students",
  auth("teacher"),
  teacherDashboardController.getExamAttendees
);

export default router;
