require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const pdfRoutes = require("./routes/pdf");
const flashcardRoutes = require("./routes/flashcards");
const quizRoutes = require("./routes/quiz");
const chatRoutes = require("./routes/chat");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Static uploads directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/pdf", pdfRoutes);
app.use("/api/flashcards", flashcardRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/chat", chatRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Study Assistant API is running" });
});

// Test Grok API connectivity
app.get("/api/test-grok", async (req, res) => {
  try {
    const { OpenAI } = require("openai");
    const client = new OpenAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: "https://api.x.ai/v1",
    });
    const completion = await client.chat.completions.create({
      model: "grok-3-mini",
      messages: [{ role: "user", content: "Say hello in one word." }],
    });
    const text = completion.choices[0].message.content;
    res.json({ status: "ok", response: text, apiKeyPrefix: process.env.XAI_API_KEY?.substring(0, 10) + "..." });
  } catch (error) {
    console.error("Grok Test Error:", error);
    res.status(500).json({
      status: "error",
      errorName: error.constructor?.name,
      message: error.message,
      apiKeyPrefix: process.env.XAI_API_KEY?.substring(0, 10) + "...",
      apiKeyLength: process.env.XAI_API_KEY?.length,
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res.status(500).json({
    error: "Internal server error",
    message: err.message,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Study Assistant Backend running on port ${PORT}`);
});
