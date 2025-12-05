import { Exam, Question } from "../schemas/index.js";

export const createExam = async ({
  subjectName,
  notes,
  questions,
  createdBy,
}) => {
  // Check if exam with same subject name already exists (not deleted)
  const existingExam = await Exam.findOne({
    subjectName,
    isDeleted: false,
  });

  if (existingExam) {
    throw new Error("Already exam created with this subject name");
  }

  // create exam
  const exam = await Exam.create({
    subjectName,
    notes,
    createdBy,
  });

  // map examId to each question
  const formattedQuestions = questions.map((q) => ({
    ...q,
    examId: exam._id,
  }));

  // insert all questions
  const savedQuestions = await Question.insertMany(formattedQuestions);

  // update exam with question references
  exam.questions = savedQuestions.map((q) => q._id);
  await exam.save();

  return exam;
};

export const getAllExamsByTeacher = async (teacherId) => {
  const exams = await Exam.find({
    createdBy: teacherId,
    isDeleted: false,
  })
    .populate("questions")
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });

  return exams;
};

export const updateExam = async (examId, teacherId, updateData) => {
  const { subjectName, notes, questions, updateQuestions } = updateData;

  try {
    // Find exam and verify ownership
    const exam = await Exam.findOne({
      _id: examId,
      createdBy: teacherId,
      isDeleted: false,
    });

    if (!exam) {
      throw new Error("Exam not found");
    }

    // Check if subject name is being changed and if it already exists
    if (subjectName !== undefined && subjectName !== exam.subjectName) {
      const existingExam = await Exam.findOne({
        subjectName,
        isDeleted: false,
        _id: { $ne: examId }, // Exclude current exam
      });

      if (existingExam) {
        throw new Error("Already exam created with this subject name");
      }
    }

    // Update exam fields
    if (subjectName !== undefined) exam.subjectName = subjectName;
    if (notes !== undefined) exam.notes = notes;

    // If updateQuestions is provided, update individual questions
    if (updateQuestions && Array.isArray(updateQuestions)) {
      for (const updateQ of updateQuestions) {
        const question = await Question.findOne({
          _id: updateQ._id,
          examId: exam._id,
        });

        if (!question) {
          throw new Error(`Question with ID ${updateQ._id} not found in this exam`);
        }

        // Update question fields
        if (updateQ.questionText !== undefined) {
          question.questionText = updateQ.questionText;
        }
        if (updateQ.options !== undefined) {
          question.options = updateQ.options;
        }
        if (updateQ.correctAnswerIndex !== undefined) {
          question.correctAnswerIndex = updateQ.correctAnswerIndex;
        }

        await question.save();
      }
    }

    // If questions array is provided, replace all questions
    if (questions && Array.isArray(questions)) {
      // Delete existing questions
      await Question.deleteMany({ examId: exam._id });

      // Create new questions
      const formattedQuestions = questions.map((q) => ({
        ...q,
        examId: exam._id,
      }));

      const savedQuestions = await Question.insertMany(formattedQuestions);
      exam.questions = savedQuestions.map((q) => q._id);
    }

    await exam.save();

    // Populate and return
    await exam.populate("questions");
    await exam.populate("createdBy", "name email");

    return exam;
  } catch (err) {
    // Re-throw known errors
    if (err.message === "Exam not found" || err.message.includes("Already exam created")) {
      throw err;
    }
    // Handle MongoDB errors
    if (err.name === "CastError") {
      throw new Error("Invalid exam ID format");
    }
    // Re-throw other errors
    throw err;
  }
};

export const deleteExam = async (examId, teacherId) => {
  const exam = await Exam.findOne({
    _id: examId,
    createdBy: teacherId,
    isDeleted: false,
  });

  if (!exam) {
    throw new Error("Exam not found or you don't have permission to delete it");
  }

  // Soft delete
  exam.isDeleted = true;
  await exam.save();

  return exam;
};
