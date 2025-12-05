import express from "express";
import auth from "../middleware/auth.middleware.js";
import teacherExamController from "../controllers/teacherExam.controller.js";

const router = express.Router();

router.post("/exams", auth("teacher"), teacherExamController.createExam);
router.get("/exams", auth("teacher"), teacherExamController.getAllExams);
router.put("/exams/:examId", auth("teacher"), teacherExamController.updateExam);
router.delete(
  "/exams/:examId",
  auth("teacher"),
  teacherExamController.deleteExam
);

export default router;
