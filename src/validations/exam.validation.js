import Joi from "joi";

export const createExamSchema = Joi.object({
  subjectName: Joi.string().required(),
  notes: Joi.string().allow(""),
  questions: Joi.array()
    .min(5)
    .max(15)
    .items(
      Joi.object({
        questionText: Joi.string().required(),
        options: Joi.array().items(Joi.string()).min(2).required(),
        correctAnswerIndex: Joi.number().required(),
      })
    )
    .required(),
});

export const updateExamSchema = Joi.object({
  subjectName: Joi.string().optional(),
  notes: Joi.string().allow("").optional(),
  questions: Joi.array()
    .min(5)
    .max(15)
    .items(
      Joi.object({
        questionText: Joi.string().required(),
        options: Joi.array().items(Joi.string()).min(2).required(),
        correctAnswerIndex: Joi.number().required(),
      })
    )
    .optional(),
  // Support for updating individual questions by ID
  updateQuestions: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().required(),
        questionText: Joi.string().optional(),
        options: Joi.array().items(Joi.string()).min(2).optional(),
        correctAnswerIndex: Joi.number().optional(),
      })
    )
    .optional(),
});
