import React, { useEffect, useState } from "react";
import { Database, Test } from "./types";
import { DEFAULT_TESTS, DEFAULT_STUDENTS } from "./data";
import StudentCabinet from "./components/StudentCabinet";
import TutorDashboard from "./components/TutorDashboard";
import TestEditor from "./components/TestEditor";
import { AlertCircle, GraduationCap } from "lucide-react";

export default function App() {
  const [studentId, setStudentId] = useState<string | null>(null);
  const [tutorViewingId, setTutorViewingId] = useState<string | null>(null);
  const [db, setDB] = useState<Database | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Editor states
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [isCreatingTest, setIsCreatingTest] = useState(false);

  // Theme state (Light mode is default, but user wants toggle)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  // 1. Read URL params on load and set Student ID if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sId = params.get("studentId");
    if (sId) {
      setStudentId(sId);
    }
  }, []);

  // 2. Fetch tutor database on mount
  const fetchDB = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/db");
      if (!res.ok) throw new Error("Не удалось загрузить базу данных с сервера");
      
      let serverDB: Database = await res.json();
      
      // If the database on server is completely fresh/empty, seed it with the beautiful defaults!
      if (!serverDB.tests || serverDB.tests.length === 0) {
        serverDB = {
          tests: DEFAULT_TESTS,
          students: DEFAULT_STUDENTS
        };
        // Sync back the seeded DB to server instantly so it's persisted
        await fetch("/api/db", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(serverDB)
        });
      }

      setDB(serverDB);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Ошибка соединения с сервером");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDB();
  }, []);

  // 3. Save database changes helper (propagates to both state and backend)
  const handleSaveDB = async (newDB: Database) => {
    setDB(newDB);
    try {
      const res = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDB)
      });
      if (!res.ok) {
        throw new Error("Не удалось синхронизировать изменения с сервером");
      }
    } catch (err) {
      console.error("Error syncing DB to server:", err);
      alert("Внимание: изменения сохранены локально, но не синхронизировались с сервером. Пожалуйста, проверьте подключение.");
    }
  };

  // 4. Update Document class for Dark/Light theme toggles
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  // 5. Test Editor Save Handler
  const handleSaveTest = (test: Test) => {
    if (!db) return;

    let updatedTests: Test[];
    const exists = db.tests.some((t) => t.id === test.id);
    
    if (exists) {
      updatedTests = db.tests.map((t) => (t.id === test.id ? test : t));
    } else {
      updatedTests = [...db.tests, test];
    }

    const updatedDB: Database = {
      ...db,
      tests: updatedTests
    };

    handleSaveDB(updatedDB);
    setEditingTest(null);
    setIsCreatingTest(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#06061e] text-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-400"></div>
        <p className="mt-4 text-sm font-light font-sans text-violet-300">Загрузка платформы «Домашка»...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#06061e] px-4">
        <div className="max-w-md w-full p-8 bg-[#0a0a25]/60 backdrop-blur-md border border-violet-500/20 rounded-3xl shadow-lg text-center">
          <AlertCircle className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h2 className="text-lg font-light text-neutral-100 mb-2">Ошибка подключения</h2>
          <p className="text-xs text-neutral-400 mb-6 font-light">
            Платформа «Домашка» не смогла соединиться с сервером для загрузки базы. Пожалуйста, перезапустите приложение.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] text-white font-light rounded-xl shadow-md transition-all active:scale-[0.98] text-xs cursor-pointer"
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  const activeStudentId = studentId || tutorViewingId;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#030312] text-neutral-800 dark:text-neutral-100 transition-colors duration-300 pb-12">
      {/* Tutor viewing mode navigation bar */}
      {tutorViewingId && (
        <header className="bg-violet-950/75 backdrop-blur-md border-b border-violet-500/20 px-4 py-3 sticky top-0 z-50">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-violet-200">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
              <span className="font-light">
                Вы вошли в кабинет ученика <strong className="font-semibold text-white">{db?.students.find(s => s.id === tutorViewingId)?.name}</strong> в режиме просмотра
              </span>
            </div>
            <button
              onClick={() => setTutorViewingId(null)}
              className="px-3.5 py-1.5 bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/30 text-white rounded-lg transition-all font-light cursor-pointer text-[11px]"
            >
              Вернуться в кабинет преподавателя
            </button>
          </div>
        </header>
      )}

      {/* Dynamic top safety bar (Only for real student view) */}
      {studentId ? (
        <header className="border-b border-neutral-200/20 dark:border-violet-950/40 bg-white/75 dark:bg-[#06061e]/75 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8c81bd] to-[#6b699c] text-white flex items-center justify-center font-bold text-sm tracking-tight shadow-sm shadow-[#8c81bd]/20">
                Д
              </div>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm tracking-tight font-sans">
                Домашка
              </span>
            </div>
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-violet-400" />
              Обучение без преград
            </span>
          </div>
        </header>
      ) : null}

      <main className={tutorViewingId ? "pt-2" : "pt-6"}>
        {activeStudentId ? (
          /* Student Cabinet Workspace */
          <StudentCabinet studentId={activeStudentId} />
        ) : (
          /* Tutor Workspace Cabinet with separate sub-views */
          <div className="max-w-7xl mx-auto px-4">
            {isCreatingTest || editingTest ? (
              <TestEditor
                initialTest={editingTest}
                onSave={handleSaveTest}
                onCancel={() => {
                  setEditingTest(null);
                  setIsCreatingTest(false);
                }}
              />
            ) : (
              db && (
                <TutorDashboard
                  db={db}
                  onSaveDB={handleSaveDB}
                  onEditTest={(test) => setEditingTest(test)}
                  onCreateTest={() => setIsCreatingTest(true)}
                  isDark={isDark}
                  onToggleTheme={() => setIsDark(!isDark)}
                  onViewStudentCabinet={setTutorViewingId}
                />
              )
            )}
          </div>
        )}
      </main>
    </div>
  );
}
