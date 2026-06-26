import React, { useEffect, useState, useRef } from "react";
import { AssignedTest, Question } from "../types";
import { CheckCircle2, XCircle, Clock, EyeOff, MessageSquare, ArrowRight, ShieldCheck, TrendingUp, Sparkles, AlertCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";

interface StudentCabinetProps {
  studentId: string;
}

export default function StudentCabinet({ studentId }: StudentCabinetProps) {
  const [cabinetData, setCabinetData] = useState<{
    studentName: string;
    studentId: string;
    assignedTests: AssignedTest[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active test state
  const [activeTest, setActiveTest] = useState<AssignedTest | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [discussRequested, setDiscussRequested] = useState<Record<string, boolean>>({});
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [focusLossCount, setFocusLossCount] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch student data on mount/id change
  const fetchCabinet = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/student-cabinet/${studentId}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Не удалось загрузить ваш кабинет");
      }
      const data = await res.json();
      setCabinetData(data);
    } catch (err: any) {
      setError(err.message || "Ошибка подключения");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCabinet();
  }, [studentId]);

  // Handle page/tab visibility monitoring during active test
  useEffect(() => {
    if (!activeTest) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setFocusLossCount((prev) => prev + 1);
      }
    };

    const handleBlur = () => {
      setFocusLossCount((prev) => prev + 1);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [activeTest]);

  // Handle active test timer
  useEffect(() => {
    if (activeTest) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeTest]);

  const handleStartTest = async (assigned: AssignedTest) => {
    try {
      const res = await fetch(`/api/student-cabinet/${studentId}/start/${assigned.testId}`, {
        method: "POST"
      });
      if (!res.ok) throw new Error("Не удалось запустить тест");
      
      setActiveTest(assigned);
      setAnswers({});
      setDiscussRequested({});
      setTimerSeconds(0);
      setFocusLossCount(0);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleDiscuss = async (qId: string) => {
    const nextVal = !discussRequested[qId];
    setDiscussRequested(prev => ({ ...prev, [qId]: nextVal }));

    if (activeTest) {
      try {
        await fetch(`/api/student-cabinet/${studentId}/discuss/${activeTest.testId}/${qId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requested: nextVal })
        });
      } catch (err) {
        console.error("Error setting discuss flag:", err);
      }
    }
  };

  const handleToggleDiscussAfterCompletion = async (testId: string, qId: string, currentVal: boolean) => {
    const nextVal = !currentVal;
    
    // Optimistic update
    if (cabinetData) {
      const updatedTests = cabinetData.assignedTests.map(t => {
        if (t.testId === testId) {
          return {
            ...t,
            discussRequested: {
              ...(t.discussRequested || {}),
              [qId]: nextVal
            }
          };
        }
        return t;
      });
      setCabinetData({ ...cabinetData, assignedTests: updatedTests });
    }

    try {
      await fetch(`/api/student-cabinet/${studentId}/discuss/${testId}/${qId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requested: nextVal })
      });
    } catch (err) {
      console.error("Error toggling discuss completion:", err);
    }
  };

  const handleSelectSingle = (qId: string, optIdx: number) => {
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
  };

  const handleToggleMultiple = (qId: string, optIdx: number, maxCount: number) => {
    const current = answers[qId] || Array(maxCount).fill(false);
    const updated = [...current];
    updated[optIdx] = !updated[optIdx];
    setAnswers((prev) => ({ ...prev, [qId]: updated }));
  };

  const handleSelectMatching = (qId: string, leftIdx: number, rightIdx: number, totalLeft: number) => {
    const current = answers[qId] || Array(totalLeft).fill(0);
    const updated = [...current];
    updated[leftIdx] = rightIdx;
    setAnswers((prev) => ({ ...prev, [qId]: updated }));
  };

  const handleSubmitTest = async () => {
    if (!activeTest) return;

    try {
      const res = await fetch(`/api/student-cabinet/${studentId}/submit/${activeTest.testId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          timeSpent: timerSeconds,
          tabFocusLossCount: focusLossCount,
          discussRequested
        })
      });

      if (!res.ok) throw new Error("Ошибка при отправке ответов");

      const result = await res.json();
      setActiveTest(null);
      fetchCabinet(); // reload cabinet to show results!
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Helper formats
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const translateGrade = (percentage: number) => {
    if (percentage < 50) return { label: "2 (Неудовлетворительно)", color: "text-rose-500 bg-rose-50 border-rose-100 dark:bg-rose-950/20 dark:border-rose-900/40" };
    if (percentage < 70) return { label: "3 (Удовлетворительно)", color: "text-amber-600 bg-amber-50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/40" };
    if (percentage < 85) return { label: "4 (Хорошо)", color: "text-violet-400 bg-violet-950/10 border-violet-500/10 dark:bg-violet-950/20 dark:border-violet-900/40" };
    return { label: "5 (Отлично!)", color: "text-emerald-500 bg-emerald-50 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900/40" };
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-400"></div>
        <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400 font-sans font-light">Загрузка вашего личного кабинета...</p>
      </div>
    );
  }

  if (error || !cabinetData) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white dark:bg-neutral-900 rounded-2xl border border-rose-100 dark:border-rose-950 shadow-md">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-2">Кабинет недоступен</h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-6 leading-relaxed">
          {error || "Ссылка недействительна. Возможно, преподаватель закрыл или удалил этот кабинет."}
        </p>
        <p className="text-[11px] text-neutral-400 dark:text-neutral-500 italic">
          Пожалуйста, свяжитесь со своим репетитором для получения новой ссылки.
        </p>
      </div>
    );
  }

  // Pre-calculate statistics for charts
  const completedTests = cabinetData.assignedTests
    .filter((t) => t.status === "completed")
    .sort((a, b) => new Date(a.completedAt || "").getTime() - new Date(b.completedAt || "").getTime());

  const chartData = completedTests.map((t, idx) => {
    const total = t.totalScore || 0;
    const max = t.maxPossibleScore || 1;
    const percent = Math.round((total / max) * 100);
    return {
      name: t.testDetails?.title.substring(0, 15) + "..." || `Тест ${idx + 1}`,
      "Процент верных": percent,
      "Балл": total,
      date: new Date(t.completedAt || "").toLocaleDateString("ru-RU")
    };
  });

  const allKims = (Array.from(
    new Set(
      completedTests.flatMap((test) =>
        test.testDetails?.questions.map((q) => q.kimNumber || q.label) || []
      )
    )
  ) as string[]).sort((a, b) => {
    const numA = parseInt(a, 10);
    const numB = parseInt(b, 10);
    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }
    return a.localeCompare(b);
  });

    return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* 1. Header with Student Info */}
      <div className="bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-transparent border border-slate-200 dark:border-violet-950/40 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-light uppercase tracking-wider text-violet-500 dark:text-violet-300">
              Личный кабинет ученика
            </span>
            <span className="w-1 h-1 bg-neutral-300 rounded-full"></span>
            <span className="text-xs text-neutral-400 font-mono">ID: {studentId.substring(0, 8)}</span>
          </div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight font-sans">
            👋 Привет, {cabinetData.studentName}!
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xl">
            Добро пожаловать в твою учебную комнату «Домашка». Здесь ты можешь проходить тесты, назначенные твоим репетитором, и следить за своими успехами.
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-850 px-4 py-3 rounded-xl shadow-sm text-right">
          <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Выполнено тестов</div>
          <div className="text-2xl font-bold text-neutral-800 dark:text-neutral-200 font-mono">
            {completedTests.length} <span className="text-sm font-normal text-neutral-400">/ {cabinetData.assignedTests.length}</span>
          </div>
        </div>
      </div>

      {/* 2. IF SOLVING AN ACTIVE TEST */}
      {activeTest ? (
        <div className="border border-violet-500/20 rounded-2xl bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md p-6 md:p-8 space-y-6 shadow-md relative overflow-hidden">
          {/* Overlay glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl pointer-events-none"></div>

          {/* Test Top bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-neutral-100 dark:border-neutral-900 pb-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></span>
                  Идет тест
                </span>
                <span className="text-xs font-semibold text-neutral-400 uppercase">
                  {activeTest.testDetails?.type === "EGE" ? "ЕГЭ Формат" : "ОГЭ Формат"}
                </span>
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 font-sans tracking-tight">
                {activeTest.testDetails?.title}
              </h2>
            </div>

            {/* Live Stats: Timer and Focus Loss */}
            <div className="flex items-center gap-3 font-mono">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-50 dark:bg-[#0c0c22]/60 rounded-xl border border-neutral-150 dark:border-violet-950/40">
                <Clock className="w-4 h-4 text-violet-400" />
                <span className="text-sm font-bold text-neutral-700 dark:text-neutral-300">
                  {formatTime(timerSeconds)}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-colors ${
                  focusLossCount > 0
                    ? "bg-amber-50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/40 text-amber-600"
                    : "bg-neutral-50 border-neutral-100 dark:bg-neutral-900 text-neutral-500"
                }`}
                title="Регистрация переключений вкладок или сворачивания окна"
              >
                <EyeOff className="w-4 h-4" />
                <span className="text-xs font-semibold">Вкладка: {focusLossCount}</span>
              </div>
            </div>
          </div>

          {activeTest.testDetails?.description && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/40 p-4 rounded-xl italic">
              {activeTest.testDetails.description}
            </p>
          )}

          {/* Test Questions Container */}
          <div className="space-y-8">
            {activeTest.testDetails?.questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-5 md:p-6 rounded-2xl border border-neutral-200 dark:border-neutral-850 bg-white dark:bg-neutral-950 shadow-sm relative"
              >
                {/* Header */}
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-900 font-mono text-xs font-bold text-neutral-700 dark:text-neutral-300 border border-neutral-200/50 dark:border-neutral-800">
                      {q.kimNumber}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {q.label}
                      </h4>
                      <p className="text-[10px] text-neutral-400 font-medium">
                        Максимум первичных баллов: {q.primaryScore}
                      </p>
                    </div>
                  </div>

                  {/* "Хочу обсудить" button */}
                  <button
                    type="button"
                    onClick={() => handleToggleDiscuss(q.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                      discussRequested[q.id]
                        ? "bg-amber-500 border-amber-500 text-white shadow-sm shadow-amber-500/20"
                        : "bg-white dark:bg-neutral-900 text-neutral-400 dark:text-neutral-500 border-neutral-200 dark:border-neutral-800 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Хочу обсудить</span>
                  </button>
                </div>

                {/* Input components per question type */}

                {/* 1. Short answer */}
                {q.type === "short" && (
                  <div className="mt-2">
                    <label className="block text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
                      Ваш ответ:
                    </label>
                    <input
                      type="text"
                      value={answers[q.id] || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      placeholder="Введите слово или фразу..."
                      className="w-full max-w-md px-4 py-2.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-850 bg-neutral-50 dark:bg-[#080816]/60 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 focus:bg-white dark:focus:bg-[#0c0c22] transition-all font-mono"
                    />
                  </div>
                )}

                {/* 2. Single select */}
                {q.type === "single" && (
                  <div className="space-y-2 mt-2">
                    <label className="block text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
                      Выберите один верный вариант:
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          onClick={() => handleSelectSingle(q.id, oIdx)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                            answers[q.id] === oIdx
                              ? "bg-violet-950/20 border-violet-500/20 text-violet-400 dark:text-violet-300"
                              : "bg-white dark:bg-neutral-900/20 border-neutral-100 dark:border-neutral-850 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900/40"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`ans-sing-${q.id}`}
                            checked={answers[q.id] === oIdx}
                            onChange={() => {}} // handled by click on container
                            className="w-4 h-4 text-violet-500 border-neutral-300 focus:ring-violet-400 cursor-pointer"
                          />
                          <span className="text-xs font-medium leading-relaxed">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Multiple select */}
                {q.type === "multiple" && (
                  <div className="space-y-2 mt-2">
                    <label className="block text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
                      Отметьте один или несколько верных вариантов:
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isChecked = !!(answers[q.id] && answers[q.id][oIdx]);
                        return (
                          <label
                            key={oIdx}
                            onClick={() => handleToggleMultiple(q.id, oIdx, q.options.length)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                              isChecked
                                ? "bg-violet-950/20 border-violet-500/20 text-violet-400 dark:text-violet-300"
                                : "bg-white dark:bg-neutral-900/20 border-neutral-100 dark:border-neutral-850 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}} // handled by container
                              className="w-4 h-4 text-violet-500 border-neutral-300 rounded focus:ring-violet-400 cursor-pointer"
                            />
                            <span className="text-xs font-medium leading-relaxed">{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Matching */}
                {q.type === "matching" && (
                  <div className="space-y-4 mt-2">
                    <label className="block text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1">
                      Установите соответствие для каждого элемента слева:
                    </label>
                    <div className="space-y-3">
                      {q.matchingLeft.map((leftVal, lIdx) => {
                        const selectedRightIdx = (answers[q.id] && answers[q.id][lIdx]) ?? 0;
                        return (
                          <div
                            key={lIdx}
                            className="flex flex-col sm:flex-row sm:items-center gap-2 bg-neutral-50/50 dark:bg-neutral-900/30 p-3 rounded-xl border border-neutral-100 dark:border-neutral-850"
                          >
                            <div className="flex-1 flex items-center gap-2">
                              <span className="font-mono text-xs text-neutral-400">
                                {String.fromCharCode(65 + lIdx)})
                              </span>
                              <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                                {leftVal}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-neutral-400 font-semibold select-none">→</span>
                              <select
                                value={selectedRightIdx}
                                onChange={(e) => handleSelectMatching(q.id, lIdx, Number(e.target.value), q.matchingLeft.length)}
                                className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-violet-400 font-medium cursor-pointer"
                              >
                                {q.matchingRight.map((rVal, rIdx) => (
                                  <option key={rIdx} value={rIdx}>
                                    {rIdx + 1}) {rVal.substring(0, 45)}{rVal.length > 45 ? "..." : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Test Action bar */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-t border-neutral-100 dark:border-neutral-900 pt-6">
            <p className="text-xs text-neutral-400 flex items-center gap-1 font-light">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-400" />
              Все ответы будут отправлены на проверку автоматически.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Вы хотите отменить прохождение? Ответы не сохранятся.")) {
                    setActiveTest(null);
                  }
                }}
                className="px-4 py-2 text-xs font-light text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 dark:text-neutral-300 rounded-xl transition-colors"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSubmitTest}
                className="px-6 py-2.5 text-xs font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] rounded-xl shadow-[0_0_20px_rgba(130,116,165,0.35)] hover:shadow-[0_0_25px_rgba(130,116,165,0.5)] border border-[#8c81bd]/30 transition-all active:scale-[0.98]"
              >
                Завершить и отправить работу
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 3. ASSIGNED TESTS LIST */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Active assignments list */}
          <div className="lg:col-span-7 space-y-6">
            <h3 className="text-lg font-bold text-neutral-800 dark:text-neutral-200 font-sans tracking-tight flex items-center gap-2">
              📚 Твои задания
            </h3>

            <div className="space-y-4">
              {cabinetData.assignedTests.length === 0 ? (
                <div className="text-center py-12 px-4 bg-white dark:bg-[#0a0a22]/60 backdrop-blur-md rounded-2xl border border-neutral-100 dark:border-violet-950/40">
                  <Sparkles className="w-8 h-8 text-violet-400 mx-auto mb-2 animate-pulse" />
                  <p className="text-sm font-light text-neutral-600 dark:text-neutral-400">Нет назначенных тестов</p>
                  <p className="text-xs text-neutral-400 mt-1 font-light">Твой репетитор пока не назначил тебе проверочных работ.</p>
                </div>
              ) : (
                cabinetData.assignedTests.map((assigned) => {
                  const isCompleted = assigned.status === "completed";
                  const scorePercentage = assigned.maxPossibleScore
                    ? Math.round(((assigned.totalScore || 0) / assigned.maxPossibleScore) * 100)
                    : 0;

                  return (
                    <div
                      key={assigned.testId}
                      className={`p-5 rounded-2xl border transition-all ${
                        isCompleted
                          ? "bg-neutral-50/50 border-neutral-150 dark:bg-neutral-900/10 dark:border-neutral-850"
                          : "bg-white dark:bg-[#0c0c22]/50 border-neutral-200 dark:border-violet-950/50 shadow-sm hover:border-violet-500/30 dark:hover:border-violet-500/20"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400">
                              {assigned.testDetails?.type || "ЕГЭ"}
                            </span>
                            <span className="text-[10px] text-neutral-400">
                              Назначен: {new Date(assigned.assignedAt).toLocaleDateString("ru-RU")}
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 font-sans">
                            {assigned.testDetails?.title || "Удаленный тест"}
                          </h4>
                        </div>

                        {/* Status / Button */}
                        <div>
                          {isCompleted ? (
                            <div className="text-right">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/30">
                                <CheckCircle2 className="w-3 h-3" /> Сдано
                              </span>
                              <div className="text-[11px] text-neutral-400 mt-1 font-mono font-bold">
                                {assigned.totalScore} / {assigned.maxPossibleScore} б ({scorePercentage}%)
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartTest(assigned)}
                              className="px-4 py-2 text-xs font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] rounded-xl shadow-[0_0_15px_rgba(130,116,165,0.3)] hover:shadow-[0_0_20px_rgba(130,116,165,0.45)] border border-[#8c81bd]/20 transition-all flex items-center gap-1 hover:gap-1.5 active:scale-[0.98] cursor-pointer"
                            >
                              <span>Начать тест</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-all" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Brief details if completed */}
                      {isCompleted && (
                        <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-900 flex flex-wrap gap-4 text-[11px] text-neutral-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Времени затрачено: {formatTime(assigned.timeSpent || 0)}
                          </span>
                          <span className="flex items-center gap-1">
                            <EyeOff className="w-3.5 h-3.5" /> Сворачиваний: {assigned.tabFocusLossCount}
                          </span>
                          {assigned.testDetails?.type === "OGE" && (
                            <span className="font-light text-violet-400 dark:text-violet-300">
                              Оценка: {translateGrade(scorePercentage).label.substring(0, 1)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 4. STATISTICS GRAPH & PROGRESS HISTORY FOR COMPLETED TESTS */}
          <div className="lg:col-span-5 space-y-6">
            <h3 className="text-lg font-light text-neutral-800 dark:text-neutral-200 font-sans tracking-tight flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-violet-400" /> Твоя статистика
            </h3>

            {completedTests.length === 0 ? (
              <div className="p-6 bg-white dark:bg-[#0c0c22]/60 backdrop-blur-md rounded-2xl border border-neutral-100 dark:border-violet-950/40 text-center text-neutral-400 text-xs font-light">
                График прогресса появится здесь, когда ты завершишь хотя бы один тест.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Recharts progress chart */}
                <div className="bg-white dark:bg-[#0c0c22]/60 backdrop-blur-md p-5 rounded-3xl border border-neutral-200/60 dark:border-violet-950/40 shadow-sm">
                  <h4 className="text-xs font-light text-neutral-500 uppercase tracking-wider mb-4 font-sans">
                    Прогресс успеваемости (% верных)
                  </h4>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                           <linearGradient id="studentGrad" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="5%" stopColor="#8c81bd" stopOpacity={0.25}/>
                             <stop offset="95%" stopColor="#8c81bd" stopOpacity={0}/>
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} domain={[0, 100]} />
                        <Tooltip />
                        <Area
                           type="monotone"
                           dataKey="Процент верных"
                           stroke="#8c81bd"
                           strokeWidth={1.5}
                           fillOpacity={1}
                           fill="url(#studentGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Performance by questions (дата пробника, задания, где плюс где минус) */}
                <div className="bg-white dark:bg-[#0c0c22]/60 backdrop-blur-md rounded-3xl border border-neutral-200/60 dark:border-violet-950/40 shadow-sm p-5 space-y-4">
                  <h4 className="text-xs font-light text-neutral-500 uppercase tracking-wider font-sans">
                    Позадачный анализ пробников
                  </h4>

                  <div className="space-y-5 max-h-96 overflow-y-auto pr-1">
                    {completedTests.map((test, tIdx) => {
                      const dateStr = new Date(test.completedAt || "").toLocaleDateString("ru-RU");
                      return (
                        <div key={test.testId} className="border-b border-neutral-150 dark:border-violet-950/40 pb-4 last:border-b-0 last:pb-0">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-[11px] font-light text-violet-400 dark:text-violet-300 font-sans">
                              {test.testDetails?.title}
                            </span>
                            <span className="text-[10px] text-neutral-400 font-mono">{dateStr}</span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            {test.testDetails?.questions.map((q: any) => {
                              const score = test.scores[q.id] ?? 0;
                              const isFullScore = score === Number(q.primaryScore);
                              const isPartScore = score > 0 && score < Number(q.primaryScore);
                              const discuss = !!(test.discussRequested && test.discussRequested[q.id]);

                              return (
                                <div
                                  key={q.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-100 dark:border-neutral-850"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {isFullScore ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    ) : isPartScore ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                    )}
                                    <span className="font-medium text-neutral-700 dark:text-neutral-300 truncate">
                                      Ким {q.kimNumber}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5 font-mono">
                                    <span className="text-[10px] text-neutral-500">
                                      {score}/{q.primaryScore}б
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleDiscussAfterCompletion(test.testId, q.id, discuss)}
                                      className={`p-1 rounded-md transition-colors ${
                                        discuss
                                          ? "text-amber-500 bg-amber-50 dark:bg-amber-950/30"
                                          : "text-neutral-300 hover:text-amber-500 dark:text-neutral-600"
                                      }`}
                                      title={discuss ? "Запрос обсуждения активен" : "Нажмите, чтобы запросить обсуждение задания с репетитором"}
                                    >
                                      <MessageSquare className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Summary Table for Completed Tests */}
      {!activeTest && completedTests.length > 0 && (
          <div className="bg-white dark:bg-[#0c0c22]/60 backdrop-blur-md rounded-3xl border border-neutral-200/60 dark:border-violet-950/40 p-6 shadow-sm space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider font-sans">
                Сводная таблица успеваемости по КИМ / Заданиям (+/-)
              </h4>
              <p className="text-[11px] text-neutral-400 mt-0.5 font-light">
                Прорешанные задания по датам. Зелёный (+) — верно, Красный (-) — ошибка, Жёлтый (+/-) — частично верно. Наведите на ячейку, чтобы увидеть балл.
              </p>
            </div>

            <div className="overflow-x-auto border border-neutral-100 dark:border-violet-950/40 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-neutral-150 dark:border-violet-950/40">
                    <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap min-w-[100px]">Дата решения</th>
                    <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap min-w-[150px]">Название теста</th>
                    <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 text-center whitespace-nowrap min-w-[80px]">Итог (% верных)</th>
                    {allKims.map((kim) => (
                      <th key={kim} className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 text-center whitespace-nowrap font-mono">
                        {kim.startsWith("Задание") ? kim.replace("Задание", "З.") : `Ким ${kim}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {completedTests.map((test) => {
                    const dateStr = new Date(test.completedAt || "").toLocaleDateString("ru-RU");
                    const percent = test.maxPossibleScore
                      ? Math.round(((test.totalScore || 0) / test.maxPossibleScore) * 100)
                      : 0;

                    return (
                      <tr key={test.testId} className="border-b border-neutral-100 dark:border-neutral-900/40 hover:bg-neutral-50/50 dark:hover:bg-[#0c0c22]/30 transition-all">
                        <td className="p-3 font-mono text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                          {dateStr}
                        </td>
                        <td className="p-3 text-neutral-700 dark:text-neutral-300 font-medium truncate max-w-[200px]" title={test.testDetails?.title}>
                          {test.testDetails?.title}
                        </td>
                        <td className="p-3 text-center font-mono font-semibold whitespace-nowrap">
                          <span className={percent >= 85 ? "text-emerald-500" : percent >= 70 ? "text-violet-400" : percent >= 50 ? "text-amber-500" : "text-rose-500"}>
                            {test.totalScore}/{test.maxPossibleScore} ({percent}%)
                          </span>
                        </td>
                        {allKims.map((kim) => {
                          const q = test.testDetails?.questions.find((quest: any) => quest.kimNumber === kim || quest.label === kim);
                          if (!q) {
                            return (
                              <td key={kim} className="p-3 text-center text-neutral-300 dark:text-neutral-700 whitespace-nowrap font-light select-none">—</td>
                            );
                          }

                          const score = test.scores[q.id] ?? 0;
                          const isFull = score === Number(q.primaryScore);
                          const isPart = score > 0 && score < Number(q.primaryScore);

                          if (isFull) {
                            return (
                              <td key={kim} className="p-3 text-center whitespace-nowrap">
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold text-xs cursor-help" title={`Верно! Баллы: ${score}/${q.primaryScore}`}>
                                  +
                                </span>
                              </td>
                            );
                          } else if (isPart) {
                            return (
                              <td key={kim} className="p-3 text-center whitespace-nowrap">
                                <span className="inline-flex items-center justify-center px-1.5 h-6 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold text-[10px] cursor-help" title={`Частично верно! Баллы: ${score}/${q.primaryScore}`}>
                                  +/-
                                </span>
                              </td>
                            );
                          } else {
                            return (
                              <td key={kim} className="p-3 text-center whitespace-nowrap">
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20 font-bold text-xs cursor-help" title={`Неверно! Баллы: ${score}/${q.primaryScore}`}>
                                  -
                                </span>
                              </td>
                            );
                          }
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>
  );
}
