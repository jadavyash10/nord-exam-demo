import express from "express";
import authRoute from "./auth.route.js";
import examRoute from "./teacherExam.routes.js";
import studentRoute from "./student.routes.js";

const router = express.Router();

router.use("/api/auth", authRoute);
router.use("/api/teacher", examRoute);
router.use("/api/student", studentRoute);

export default router;
