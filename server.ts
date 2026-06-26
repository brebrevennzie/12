import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

app.use(express.json({ limit: "50mb" }));

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialDB = { tests: [], students: [] };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
      return initialDB;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database file, returning empty state:", error);
    return { tests: [], students: [] };
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to database file:", error);
  }
}

// Ensure DB file exists at startup
readDB();

// API ROUTES

// 1. Get entire DB (Tutor)
app.get("/api/db", (req, res) => {
  res.json(readDB());
});

// 2. Sync entire DB (Tutor)
app.post("/api/db", (req, res) => {
  try {
    const data = req.body;
    if (!data || typeof data !== "object") {
      return res.status(400).json({ error: "Invalid data format" });
    }
    writeDB(data);
    res.json({ success: true, message: "Database synchronized successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Student Cabinet (Student access by link, no auth)
app.get("/api/student-cabinet/:studentId", (req, res) => {
  const { studentId } = req.params;
  const db = readDB();
  const student = db.students.find((s: any) => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ error: "Кабинет ученика не найден или был удален преподавателем" });
  }

  // Find all tests that are assigned to this student to return the test structures
  const studentTests = student.assignedTests.map((assigned: any) => {
    const originalTest = db.tests.find((t: any) => t.id === assigned.testId);
    return {
      ...assigned,
      // Only include questions if the test is assigned/started. If completed, they can see answers and score.
      // But we always need the questions to display them.
      testDetails: originalTest ? {
        id: originalTest.id,
        title: originalTest.title,
        description: originalTest.description,
        type: originalTest.type,
        // Send questions without correct answers if not completed yet, to prevent inspecting source code!
        questions: originalTest.questions.map((q: any) => {
          if (assigned.status === "completed") {
            return q; // Include everything (including correct answers for review)
          }
          // Exclude correct answer fields to prevent cheating via browser inspection
          const { correctAnswer, correctOptions, matchingCorrect, ...cleanQuestion } = q;
          return cleanQuestion;
        })
      } : null
    };
  });

  res.json({
    studentName: student.name,
    studentId: student.id,
    assignedTests: studentTests
  });
});

// 4. Start an assigned test (Student)
app.post("/api/student-cabinet/:studentId/start/:testId", (req, res) => {
  const { studentId, testId } = req.params;
  const db = readDB();
  const student = db.students.find((s: any) => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ error: "Кабинет не найден" });
  }

  const assigned = student.assignedTests.find((t: any) => t.testId === testId);
  if (!assigned) {
    return res.status(404).json({ error: "Тест не назначен этому ученику" });
  }

  if (assigned.status === "assigned") {
    assigned.status = "started";
    assigned.startedAt = new Date().toISOString();
  }

  writeDB(db);
  res.json({ success: true, status: assigned.status, startedAt: assigned.startedAt });
});

// 5. Submit test answers & stats (Student)
app.post("/api/student-cabinet/:studentId/submit/:testId", (req, res) => {
  const { studentId, testId } = req.params;
  const { answers, timeSpent, tabFocusLossCount, discussRequested } = req.body;
  
  const db = readDB();
  const student = db.students.find((s: any) => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ error: "Кабинет не найден" });
  }

  const assigned = student.assignedTests.find((t: any) => t.testId === testId);
  if (!assigned) {
    return res.status(404).json({ error: "Тест не назначен этому ученику" });
  }

  const originalTest = db.tests.find((t: any) => t.id === testId);
  if (!originalTest) {
    return res.status(404).json({ error: "Тест больше не существует в библиотеке" });
  }

  // Evaluate the answers based on 2026 Russian Language criteria and custom primary scores
  let totalScore = 0;
  let maxPossibleScore = 0;
  const scores: Record<string, number> = {};

  originalTest.questions.forEach((q: any) => {
    const studentAns = answers[q.id];
    let isCorrect = false;
    let awardedPoints = 0;
    const maxPoints = Number(q.primaryScore) || 1;
    maxPossibleScore += maxPoints;

    if (studentAns !== undefined && studentAns !== null) {
      if (q.type === "short") {
        // String comparison, case-insensitive, trim space
        const cleanStudent = String(studentAns).trim().toLowerCase();
        // Correct answers can be separated by "/"
        const correctAnswers = String(q.correctAnswer)
          .split("/")
          .map((a: string) => a.trim().toLowerCase());
        
        isCorrect = correctAnswers.some((ans: string) => ans === cleanStudent);
        awardedPoints = isCorrect ? maxPoints : 0;
      } else if (q.type === "single") {
        // Single choice, match the single index where correctOptions is true
        const correctIndex = q.correctOptions.findIndex((v: boolean) => v === true);
        isCorrect = Number(studentAns) === correctIndex;
        awardedPoints = isCorrect ? maxPoints : 0;
      } else if (q.type === "multiple") {
        // Multiple choice, studentAns is array of booleans or array of indices
        // Let's check both possibilities. We will represent selected indices.
        // Let's assume studentAns is boolean array matching options
        const studentSelected = Array.isArray(studentAns) ? studentAns : [];
        const correctSelected = q.correctOptions || [];
        
        // Check if all elements match
        let match = true;
        for (let i = 0; i < correctSelected.length; i++) {
          const studentVal = !!studentSelected[i];
          const correctVal = !!correctSelected[i];
          if (studentVal !== correctVal) {
            match = false;
            break;
          }
        }
        isCorrect = match;
        awardedPoints = isCorrect ? maxPoints : 0;
      } else if (q.type === "matching") {
        // Matching, studentAns is array of indices of selected right options for each left option
        const studentMatching = Array.isArray(studentAns) ? studentAns : [];
        const correctMatching = q.matchingCorrect || []; // Array of indices

        let correctCount = 0;
        for (let i = 0; i < correctMatching.length; i++) {
          if (Number(studentMatching[i]) === Number(correctMatching[i])) {
            correctCount++;
          }
        }

        // Standard matching scoring:
        // If everything is correct -> full points
        // If 1 mistake -> partial points?
        // Let's make it proportional or simple binary, or partial:
        // E.g., Russian language Task 8 or matching tasks:
        // Let's assign points based on how many correct matches:
        // If maxPoints > 1, let's distribute points, otherwise binary.
        if (maxPoints > 1) {
          // Proportional points
          const ratio = correctCount / correctMatching.length;
          if (ratio === 1) {
            awardedPoints = maxPoints;
          } else if (correctCount >= correctMatching.length - 1) {
            awardedPoints = Math.max(1, maxPoints - 1);
          } else if (correctCount >= correctMatching.length - 2) {
            awardedPoints = Math.max(0, maxPoints - 2);
          } else {
            awardedPoints = 0;
          }
        } else {
          isCorrect = correctCount === correctMatching.length;
          awardedPoints = isCorrect ? maxPoints : 0;
        }
        isCorrect = correctCount === correctMatching.length;
      }
    }

    scores[q.id] = awardedPoints;
    totalScore += awardedPoints;
  });

  // Update assigned test
  assigned.status = "completed";
  assigned.completedAt = new Date().toISOString();
  assigned.timeSpent = Number(timeSpent) || 0;
  assigned.tabFocusLossCount = Number(tabFocusLossCount) || 0;
  assigned.answers = answers;
  assigned.scores = scores;
  assigned.discussRequested = discussRequested || {};
  assigned.totalScore = totalScore;
  assigned.maxPossibleScore = maxPossibleScore;

  writeDB(db);
  res.json({
    success: true,
    totalScore,
    maxPossibleScore,
    completedAt: assigned.completedAt
  });
});

// 6. Toggle Student request for discussion (Student)
app.post("/api/student-cabinet/:studentId/discuss/:testId/:questionId", (req, res) => {
  const { studentId, testId, questionId } = req.params;
  const { requested } = req.body;

  const db = readDB();
  const student = db.students.find((s: any) => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ error: "Кабинет не найден" });
  }

  const assigned = student.assignedTests.find((t: any) => t.testId === testId);
  if (!assigned) {
    return res.status(404).json({ error: "Тест не назначен" });
  }

  if (!assigned.discussRequested) {
    assigned.discussRequested = {};
  }
  assigned.discussRequested[questionId] = !!requested;

  writeDB(db);
  res.json({ success: true, discussRequested: assigned.discussRequested });
});

// VITE MIDDLEWARE SETUP FOR DEV/PROD
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for non-API client routes (SPA routing)
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
