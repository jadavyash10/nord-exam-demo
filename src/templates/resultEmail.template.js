/**
 * Email template for exam result notification
 * Generates both HTML and plain text versions of the result email
 */

/**
 * Generate exam result email content
 * @param {Object} data - Email data
 * @param {string} data.studentName - Student's name
 * @param {Object} data.examInfo - Exam information
 * @param {string} data.examInfo.subjectName - Subject name
 * @param {Object} data.result - Result data
 * @param {number} data.result.score - Score percentage
 * @param {number} data.result.totalMarks - Total marks
 * @param {number} data.result.totalCorrect - Number of correct answers
 * @param {number} data.result.totalWrong - Number of incorrect answers
 * @param {Array} data.result.answers - Array of answer objects
 * @returns {Object} Object containing subject, text, and html
 */
export const generateResultEmail = (data) => {
  const { studentName, examInfo, result } = data;
  const { subjectName } = examInfo;
  const { score, totalMarks, totalCorrect, totalWrong, answers } = result;

  // Build detailed question list for plain text email
  const questionsList = answers
    .map((answer, index) => {
      const status = answer.isCorrect ? "✓ Correct" : "✗ Incorrect";
      const selectedAnswer = answer.options[answer.selectedAnswerIndex];
      const correctAnswer = answer.options[answer.correctAnswerIndex];
      return `
${index + 1}. ${answer.questionText}
   Your Answer: ${selectedAnswer} ${answer.isCorrect ? "" : `(Wrong)`}
   ${!answer.isCorrect ? `Correct Answer: ${correctAnswer}` : ""}
   Status: ${status}
      `.trim();
    })
    .join("\n\n");

  // Generate plain text email
  const text = `
Hello ${studentName},

Your exam result for ${subjectName} is now available!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXAM SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Subject: ${subjectName}
Score: ${score}%
Total Marks: ${totalMarks}
Correct Answers: ${totalCorrect}
Incorrect Answers: ${totalWrong}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
QUESTION DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${questionsList}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Thank you for taking the exam!
  `.trim();

  // Build HTML version with better formatting
  const questionsHtml = answers
    .map((answer, index) => {
      const statusIcon = answer.isCorrect ? "✓" : "✗";
      const selectedAnswer = answer.options[answer.selectedAnswerIndex];
      const correctAnswer = answer.options[answer.correctAnswerIndex];
      return `
        <div style="margin-bottom: 20px; padding: 15px; border-left: 4px solid ${
          answer.isCorrect ? "#4CAF50" : "#f44336"
        }; background-color: #f9f9f9;">
          <p style="font-weight: bold; margin: 0 0 10px 0;">
            ${index + 1}. ${answer.questionText}
          </p>
          <p style="margin: 5px 0; color: ${
            answer.isCorrect ? "#4CAF50" : "#f44336"
          };">
            <strong>${statusIcon} Status:</strong> ${
        answer.isCorrect ? "Correct" : "Incorrect"
      }
          </p>
          <p style="margin: 5px 0;">
            <strong>Your Answer:</strong> ${selectedAnswer}
          </p>
          ${
            !answer.isCorrect
              ? `<p style="margin: 5px 0; color: #4CAF50;"><strong>Correct Answer:</strong> ${correctAnswer}</p>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  // Generate HTML email
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .summary-box {
      background-color: #e3f2fd;
      padding: 20px;
      border-radius: 5px;
      margin: 20px 0;
    }
    .summary-item {
      margin: 10px 0;
    }
    h2 {
      color: #1976d2;
    }
    h3 {
      color: #424242;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <h2>Exam Result: ${subjectName}</h2>
  <p>Hello ${studentName},</p>
  <p>Your exam result for <strong>${subjectName}</strong> is now available!</p>
  
  <div class="summary-box">
    <h3 style="margin-top: 0;">Exam Summary</h3>
    <div class="summary-item"><strong>Subject:</strong> ${subjectName}</div>
    <div class="summary-item"><strong>Score:</strong> ${score}%</div>
    <div class="summary-item"><strong>Total Marks:</strong> ${totalMarks}</div>
    <div class="summary-item"><strong>Correct Answers:</strong> ${totalCorrect}</div>
    <div class="summary-item"><strong>Incorrect Answers:</strong> ${totalWrong}</div>
  </div>

  <h3>Question Details</h3>
  ${questionsHtml}

  <p style="margin-top: 30px;">Thank you for taking the exam!</p>
</body>
</html>
  `.trim();

  return {
    subject: `Exam Result: ${subjectName}`,
    text,
    html,
  };
};

