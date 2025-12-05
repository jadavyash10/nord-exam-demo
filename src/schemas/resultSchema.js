import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalCorrect: {
      type: Number,
      required: true,
    },
    totalWrong: {
      type: Number,
      required: true,
    },
    score: {
      type: Number,
      required: true,
    },
    submittedAt: {
      type: Date,
      required: true,
    },
    resultAnnounceTime: {
      type: Date,
      required: true,
    },
    resultSent: {
      type: Boolean,
      default: false,
    },
    // Detailed answers array storing question-level information
    answers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },
        selectedAnswerIndex: {
          type: Number,
          required: true,
        },
        correctAnswerIndex: {
          type: Number,
          required: true,
        },
        isCorrect: {
          type: Boolean,
          required: true,
        },
        questionText: {
          type: String,
          required: true,
        },
        options: {
          type: [String],
          required: true,
        },
      },
    ],
  },
  { timestamps: true }
);

// Add index on resultAnnounceTime for efficient querying
resultSchema.index({ resultAnnounceTime: 1 });
// Add compound index for student and exam lookup
resultSchema.index({ studentId: 1, examId: 1 });

export default mongoose.model("Result", resultSchema);

