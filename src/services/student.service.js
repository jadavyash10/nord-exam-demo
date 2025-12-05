import mongoose from "mongoose";
import { Exam, Question, Result } from "../schemas/index.js";

/**
 * Get all available exams for a student with their attempt status and result availability
 */
export const getAvailableExams = async (studentId) => {
  // Get all exams where isDeleted = false
  const exams = await Exam.find({ isDeleted: false })
    .populate("createdBy", "name")
    .select("subjectName notes createdBy questions")
    .lean();

  // Get all results for this student
  const now = new Date();
  const results = await Result.find({ studentId })
    .select("examId resultAnnounceTime totalCorrect totalWrong score")
    .lean();

  // Create maps for quick lookup
  const attemptedExamIds = new Set();
  const resultsMap = new Map();
  const announcedResultsMap = new Map();

  results.forEach((result) => {
    const examIdStr = result.examId.toString();
    attemptedExamIds.add(examIdStr);
    resultsMap.set(examIdStr, result);

    // Check if result is announced (resultAnnounceTime <= now)
    if (result.resultAnnounceTime <= now) {
      announcedResultsMap.set(examIdStr, result);
    }
  });

  // Format response with attempted flag and result availability
  return exams.map((exam) => {
    const examIdStr = exam._id.toString();
    const attempted = attemptedExamIds.has(examIdStr);
    const result = resultsMap.get(examIdStr);
    const resultAvailable = announcedResultsMap.has(examIdStr);

    const examData = {
      _id: exam._id,
      subjectName: exam.subjectName,
      createdBy: exam.createdBy.name,
      totalQuestions: exam.questions ? exam.questions.length : 0,
      notes: exam.notes,
      attempted,
      resultAvailable,
    };

    // If result is available, include result data
    if (resultAvailable && result) {
      examData.result = {
        totalCorrect: result.totalCorrect,
        totalWrong: result.totalWrong,
        score: result.score,
        totalMarks: result.totalCorrect + result.totalWrong,
        submittedAt: result.submittedAt,
        resultAnnounceTime: result.resultAnnounceTime,
      };
    }

    return examData;
  });
};

/**
 * Validate and evaluate exam submission
 */
export const evaluateExamSubmission = async (examId, studentId, answers) => {
  // Check if student already submitted this exam
  const existingResult = await Result.findOne({ examId, studentId });
  if (existingResult) {
    throw new Error("You have already submitted this exam");
  }

  // Get exam with questions
  const exam = await Exam.findOne({ _id: examId, isDeleted: false })
    .populate("questions")
    .lean();

  if (!exam) {
    throw new Error("Exam not found");
  }

  // Validate all questions answered
  if (answers.length !== exam.questions.length) {
    throw new Error("All questions must be answered");
  }

  // Check if all question IDs are present
  const questionIds = exam.questions.map((q) => q._id.toString());
  const answerQuestionIds = answers.map((a) => a.questionId?.toString());
  const allQuestionsAnswered = questionIds.every((id) =>
    answerQuestionIds.includes(id)
  );

  if (!allQuestionsAnswered) {
    throw new Error("All questions must be answered");
  }

  // Evaluate answers and prepare detailed answers array
  let totalCorrect = 0;
  let totalWrong = 0;
  const detailedAnswers = [];

  const questionsMap = new Map();
  exam.questions.forEach((q) => {
    questionsMap.set(q._id.toString(), q);
  });

  answers.forEach((answer) => {
    const question = questionsMap.get(answer.questionId?.toString());
    if (question) {
      const isCorrect =
        question.correctAnswerIndex === answer.selectedAnswerIndex;
      if (isCorrect) {
        totalCorrect++;
      } else {
        totalWrong++;
      }

      // Store detailed answer information
      detailedAnswers.push({
        questionId: question._id,
        selectedAnswerIndex: answer.selectedAnswerIndex,
        correctAnswerIndex: question.correctAnswerIndex,
        isCorrect,
        questionText: question.questionText,
        options: question.options,
      });
    }
  });

  // Calculate score out of 100
  const totalQuestions = exam.questions.length;
  const score = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;

  // Create result with detailed answers
  const submittedAt = new Date();
  const resultAnnounceTime = new Date(submittedAt.getTime() + 30 * 60 * 1000); // 30 minutes later

  const result = await Result.create({
    examId,
    studentId,
    totalCorrect,
    totalWrong,
    score: Math.round(score * 100) / 100, // Round to 2 decimal places
    submittedAt,
    resultAnnounceTime,
    resultSent: false,
    answers: detailedAnswers,
  });

  return {
    result,
    resultAnnounceTime,
  };
};

/**
 * Common aggregation pipeline for getting detailed results
 */
const getResultAggregationPipeline = (studentId, examId = null) => {
  const matchStage = {
    studentId: new mongoose.Types.ObjectId(studentId),
    resultAnnounceTime: { $lte: new Date() },
  };

  // If examId is provided, add it to match
  if (examId) {
    matchStage.examId = new mongoose.Types.ObjectId(examId);
  }

  return [
    // Match results
    {
      $match: matchStage,
    },
    // Lookup exam details
    {
      $lookup: {
        from: "exams",
        localField: "examId",
        foreignField: "_id",
        as: "exam",
      },
    },
    // Unwind exam array
    {
      $unwind: {
        path: "$exam",
        preserveNullAndEmptyArrays: true,
      },
    },
    // Lookup student details
    {
      $lookup: {
        from: "users",
        localField: "studentId",
        foreignField: "_id",
        as: "student",
      },
    },
    // Unwind student array
    {
      $unwind: {
        path: "$student",
        preserveNullAndEmptyArrays: true,
      },
    },
    // Project the final structure with all details
    {
      $project: {
        _id: 1,
        // Exam information
        examInfo: {
          _id: "$exam._id",
          subjectName: "$exam.subjectName",
          notes: "$exam.notes",
          createdAt: "$exam.createdAt",
        },
        // Student information
        studentInfo: {
          _id: "$student._id",
          name: "$student.name",
          email: "$student.email",
        },
        // Result summary
        totalCorrect: 1,
        totalWrong: 1,
        score: 1,
        totalMarks: { $add: ["$totalCorrect", "$totalWrong"] },
        // Detailed answers with question information
        answers: {
          $map: {
            input: "$answers",
            as: "answer",
            in: {
              questionId: "$$answer.questionId",
              questionText: "$$answer.questionText",
              options: "$$answer.options",
              selectedAnswerIndex: "$$answer.selectedAnswerIndex",
              correctAnswerIndex: "$$answer.correctAnswerIndex",
              isCorrect: "$$answer.isCorrect",
              selectedAnswer: {
                $arrayElemAt: [
                  "$$answer.options",
                  "$$answer.selectedAnswerIndex",
                ],
              },
              correctAnswer: {
                $arrayElemAt: [
                  "$$answer.options",
                  "$$answer.correctAnswerIndex",
                ],
              },
            },
          },
        },
        submittedAt: 1,
        resultAnnounceTime: 1,
        createdAt: 1,
      },
    },
  ];
};

/**
 * Get all announced results for a student
 */
export const getAllStudentResults = async (studentId) => {
  const pipeline = [
    ...getResultAggregationPipeline(studentId),
    // Sort by submittedAt descending (most recent first)
    {
      $sort: { submittedAt: -1 },
    },
  ];

  return await Result.aggregate(pipeline);
};

/**
 * Get specific exam result for a student
 */
export const getStudentExamResult = async (studentId, examId) => {
  const pipeline = getResultAggregationPipeline(studentId, examId);
  const results = await Result.aggregate(pipeline);

  if (results.length === 0) {
    return null;
  }

  return results[0];
};

