import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import router from "./routes/index.js";
import { startResultEmailCron } from "./services/resultEmailCron.service.js";

dotenv.config();

const app = express();

// Middleware
app.use(express.json());

// Routes
app.use(router);

// Connect to DB
connectDB();

// Start cron job for result emails
startResultEmailCron();

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
