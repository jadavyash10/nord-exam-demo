import mongoose from "mongoose";
import { User, Exam, Result } from "../schemas/index.js";

/**
 * Get all students with pagination and total exams attempted count
 */
export const getAllStudents = async (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  // Get students with pagination (include students without isDeleted field for backward compatibility)
  const students = await User.find({
    role: "student",
    $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
  })
    .select("_id name email createdAt")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  // Get total count for pagination (include students without isDeleted field for backward compatibility)
  const total = await User.countDocuments({
    role: "student",
    $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
  });

  // Get exam history for all students
  const studentIds = students.map((s) => s._id);
  const allResults = await Result.find({
    studentId: { $in: studentIds },
  })
    .populate({
      path: "examId",
      select: "subjectName",
    })
    .select("studentId examId score submittedAt")
    .sort({ submittedAt: -1 })
    .lean();

  // Group results by studentId
  const resultsByStudent = new Map();
  allResults.forEach((result) => {
    if (!result.examId) return; // Skip if exam was deleted
    
    const studentIdStr = result.studentId.toString();
    if (!resultsByStudent.has(studentIdStr)) {
      resultsByStudent.set(studentIdStr, []);
    }
    
    resultsByStudent.get(studentIdStr).push({
      examId: result.examId._id,
      subjectName: result.examId.subjectName,
      score: result.score,
      submittedAt: result.submittedAt,
    });
  });

  // Add exam history and totalExamsAttempted to each student
  const studentsWithHistory = students.map((student) => {
    const studentIdStr = student._id.toString();
    const examHistory = resultsByStudent.get(studentIdStr) || [];
    
    return {
      _id: student._id,
      name: student.name,
      email: student.email,
      createdAt: student.createdAt,
      totalExamsAttempted: examHistory.length,
      examHistory: examHistory,
    };
  });

  return {
    students: studentsWithHistory,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get exam attendees (students who attempted a specific exam)
 * Verifies that the logged-in teacher is the creator of the exam
 */
export const getExamAttendees = async (examId, teacherId) => {
  // Validate examId format
  if (!mongoose.Types.ObjectId.isValid(examId)) {
    throw new Error("Invalid exam ID format");
  }

  // Verify exam exists and teacher is the creator
  const exam = await Exam.findOne({
    _id: examId,
    createdBy: teacherId,
    isDeleted: false,
  }).lean();

  if (!exam) {
    throw new Error("Exam not found or you don't have permission to view it");
  }

  // Get all results for this exam
  const results = await Result.find({ examId })
    .populate({
      path: "studentId",
      select: "name email",
    })
    .select("studentId score submittedAt")
    .sort({ submittedAt: -1 })
    .lean();

  // Format the response (filter out any results where student was deleted)
  const attendees = results
    .filter((result) => result.studentId) // Filter out null populated students
    .map((result) => ({
      studentId: result.studentId._id,
      studentName: result.studentId.name,
      email: result.studentId.email,
      score: result.score,
      submittedAt: result.submittedAt,
    }));

  return attendees;
};

