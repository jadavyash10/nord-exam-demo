import mongoose from "mongoose";
import { Result } from "../schemas/index.js";
import { sendEmail } from "./email.service.js";
import { generateResultEmail } from "../templates/resultEmail.template.js";

// Cron job that runs every 5 minutes
export const startResultEmailCron = () => {
  // Function to process and send result emails
  const processResultEmails = async () => {
    try {
      console.log("Running result email cron job...");

      const now = new Date();

      // Use aggregation pipeline to fetch detailed results
      const results = await Result.aggregate([
        // Match results where resultSent = false and resultAnnounceTime <= now
        {
          $match: {
            resultSent: false,
            resultAnnounceTime: { $lte: now },
          },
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
        // Project the final structure
        {
          $project: {
            _id: 1,
            examInfo: {
              subjectName: "$exam.subjectName",
              notes: "$exam.notes",
            },
            studentInfo: {
              name: "$student.name",
              email: "$student.email",
            },
            totalCorrect: 1,
            totalWrong: 1,
            score: 1,
            totalMarks: { $add: ["$totalCorrect", "$totalWrong"] },
            answers: 1,
            submittedAt: 1,
          },
        },
      ]);

      console.log(`Found ${results.length} results to send emails for`);

      // Send email for each result
      for (const result of results) {
        try {
          const student = result.studentInfo;
          const exam = result.examInfo;

          if (!student || !student.email || !exam || !exam.subjectName) {
            console.error(
              `Skipping result ${result._id}: missing student or exam data`
            );
            continue;
          }

          // Generate email content using template
          const emailContent = generateResultEmail({
            studentName: student.name,
            examInfo: exam,
            result: {
              score: result.score,
              totalMarks: result.totalMarks,
              totalCorrect: result.totalCorrect,
              totalWrong: result.totalWrong,
              answers: result.answers,
            },
          });

          // Send email
          await sendEmail({
            to: student.email,
            subject: emailContent.subject,
            text: emailContent.text,
            html: emailContent.html,
          });

          // Update resultSent = true
          await Result.updateOne({ _id: result._id }, { resultSent: true });

          console.log(`Email sent successfully for result ${result._id}`);
        } catch (emailError) {
          console.error(
            `Failed to send email for result ${result._id}:`,
            emailError.message
          );
          // Continue with next result even if one fails
        }
      }

      console.log("Result email cron job completed");
    } catch (error) {
      console.error("Error in result email cron job:", error);
    }
  };

  // Run immediately on startup
  processResultEmails();

  // Then run every 1 minute (60000 milliseconds)
  const interval = setInterval(processResultEmails, 1 * 60 * 1000);

  // Store interval ID for potential cleanup (optional)
  // You can call clearInterval(interval) if needed

  console.log("Result email cron job started (runs every 1 minute)");
  
  // Return cleanup function (optional, for graceful shutdown)
  return () => {
    clearInterval(interval);
    console.log("Result email cron job stopped");
  };
};

