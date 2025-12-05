import express from "express";
import authRoute from "./auth.route.js";
import examRoute from "./teacherExam.routes.js";

const router = express.Router();

router.use("/api/auth", authRoute);
router.use("/api/teacher", examRoute);

export default router;
