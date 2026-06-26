import React, { useState } from "react";
import { Database, Student, Test } from "../types";
import {
  Users,
  BookOpen,
  Settings,
  Plus,
  Copy,
  Check,
  Trash2,
  TrendingUp,
  Clock,
  EyeOff,
  MessageSquare,
  Sparkles,
  Link,
  ChevronRight,
  Share2,
  Search,
  BookMarked,
  ArrowRight,
  UserPlus,
  AlertTriangle,
  Download,
  Upload,
  Moon,
  Sun
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface TutorDashboardProps {
  db: Database;
  onSaveDB: (newDB: Database) => void;
  onEditTest: (test: Test) => void;
  onCreateTest: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onViewStudentCabinet?: (id: string) => void;
}

export default function TutorDashboard({
  db,
  onSaveDB,
  onEditTest,
  onCreateTest,
  isDark,
  onToggleTheme,
  onViewStudentCabinet
}: TutorDashboardProps) {
  const [activeTab, setActiveTab] = useState<"students" | "library" | "settings">("students");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Student form state
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");

  // Assign Test state
  const [assignTestId, setAssignTestId] = useState("");

  // View completed test breakdown state
  const [viewingTestDetailsId, setViewingTestDetailsId] = useState<string | null>(null);

  // Filter students based on search
  const filteredStudents = db.students.filter((student) =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStudent = db.students.find((s) => s.id === selectedStudentId);

  const tutorCompletedTests = selectedStudent
    ? selectedStudent.assignedTests
        .filter((t) => t.status === "completed")
        .sort((a, b) => new Date(a.completedAt || "").getTime() - new Date(b.completedAt || "").getTime())
    : [];

  const tutorAllKims = selectedStudent
    ? (Array.from(
        new Set(
          tutorCompletedTests.flatMap((test) => {
            const originalTest = db.tests.find((t) => t.id === test.testId);
            return originalTest?.questions.map((q) => q.kimNumber || q.label) || [];
          })
        )
      ) as string[]).sort((a, b) => {
        const numA = parseInt(a, 10);
        const numB = parseInt(b, 10);
        if (!isNaN(numA) && !isNaN(numB)) {
          return numA - numB;
        }
        return a.localeCompare(b);
      })
    : [];

  // Copy link helper
  const handleCopyLink = (studentId: string) => {
    const link = `${window.location.origin}/?studentId=${studentId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(studentId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Add new student profile
  const handleAddStudent = () => {
    if (!newStudentName.trim()) return;

    const newStudent: Student = {
      id: "student-" + Date.now() + Math.random().toString(36).substring(2, 5),
      name: newStudentName.trim(),
      assignedTests: []
    };

    const updatedDB = {
      ...db,
      students: [newStudent, ...db.students]
    };

    onSaveDB(updatedDB);
    setNewStudentName("");
    setShowAddStudent(false);
    setSelectedStudentId(newStudent.id); // auto-open newly created student!
  };

  // Delete student profile
  const handleDeleteStudent = (studentId: string) => {
    if (!confirm("Вы уверены, что хотите безвозвратно удалить этот кабинет ученика? Все данные о прохождении тестов и статистика будут стерты, а ссылка перестанет работать.")) return;

    const updatedDB = {
      ...db,
      students: db.students.filter((s) => s.id !== studentId)
    };

    onSaveDB(updatedDB);
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
      setViewingTestDetailsId(null);
    }
  };

  // Assign test to selected student
  const handleAssignTest = () => {
    if (!selectedStudentId || !assignTestId) return;

    // Check if test is already assigned and not completed yet
    const alreadyAssigned = selectedStudent?.assignedTests.some(
      (t) => t.testId === assignTestId && t.status !== "completed"
    );

    if (alreadyAssigned) {
      alert("Этот тест уже назначен данному ученику и ожидает решения!");
      return;
    }

    const newAssignment = {
      testId: assignTestId,
      status: "assigned" as const,
      assignedAt: new Date().toISOString(),
      tabFocusLossCount: 0,
      answers: {},
      scores: {},
      discussRequested: {}
    };

    const updatedStudents = db.students.map((student) => {
      if (student.id === selectedStudentId) {
        return {
          ...student,
          assignedTests: [newAssignment, ...student.assignedTests]
        };
      }
      return student;
    });

    onSaveDB({ ...db, students: updatedStudents });
    setAssignTestId("");
  };

  // Delete test from student assignments
  const handleRemoveAssignment = (testId: string) => {
    if (!confirm("Убрать этот тест из кабинета ученика? Результаты и прохождение будут удалены.")) return;

    const updatedStudents = db.students.map((student) => {
      if (student.id === selectedStudentId) {
        return {
          ...student,
          assignedTests: student.assignedTests.filter((t) => t.testId !== testId)
        };
      }
      return student;
    });

    onSaveDB({ ...db, students: updatedStudents });
    if (viewingTestDetailsId === testId) setViewingTestDetailsId(null);
  };

  // Delete test from Library
  const handleDeleteTest = (testId: string) => {
    const isAssigned = db.students.some((s) => s.assignedTests.some((t) => t.testId === testId));
    let warning = "Вы действительно хотите удалить этот тест из библиотеки?";
    if (isAssigned) {
      warning += " Внимание: данный тест назначен некоторым ученикам. Его удаление сотрет результаты из их кабинетов!";
    }

    if (!confirm(warning)) return;

    // Remove from library and all student assignments
    const updatedStudents = db.students.map((student) => ({
      ...student,
      assignedTests: student.assignedTests.filter((t) => t.testId !== testId)
    }));

    const updatedTests = db.tests.filter((t) => t.id !== testId);

    onSaveDB({ tests: updatedTests, students: updatedStudents });
  };

  // Export full backup of database
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `domashka_backup_${new Date().toISOString().substring(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON backup
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && Array.isArray(parsed.tests) && Array.isArray(parsed.students)) {
          if (confirm("Вы хотите заменить текущую базу данных импортированной? Все текущие тесты и кабинеты будут заменены.")) {
            onSaveDB(parsed);
            alert("База данных успешно импортирована!");
          }
        } else {
          alert("Неверный формат резервной копии. Файл должен содержать массивы tests и students.");
        }
      } catch (err) {
        alert("Ошибка чтения файла JSON. Пожалуйста, убедитесь, что файл не поврежден.");
      }
    };
    fileReader.readAsText(file);
  };

  // Helper formatting values
  const formatTime = (totalSeconds?: number) => {
    if (totalSeconds === undefined) return "--";
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const getPercentageColor = (percentage: number) => {
    if (percentage < 50) return "text-rose-500 dark:text-rose-400";
    if (percentage < 70) return "text-amber-500 dark:text-amber-400";
    if (percentage < 85) return "text-violet-400 dark:text-violet-300";
    return "text-emerald-500 dark:text-emerald-400";
  };

  // Calculate some analytics
  const totalCompletedTests = db.students.reduce(
    (acc, s) => acc + s.assignedTests.filter((t) => t.status === "completed").length,
    0
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 py-4">
      {/* 1. Header with dynamic counters & theme selector */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md p-6 md:p-8 border border-neutral-200/60 dark:border-violet-950/40 rounded-3xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-pulse"></span>
            <span className="text-xs font-light tracking-wider uppercase text-violet-400 dark:text-violet-300">
              Мой кабинет репетитора
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-neutral-100 tracking-tight font-sans flex items-center gap-1.5">
            📝 Домашка
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Платформа для быстрой проверки знаний ОГЭ и ЕГЭ по русскому языку (актуальные критерии 2026 года)
          </p>
        </div>

        {/* Action center / Navigation */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Theme switcher */}
          <button
            onClick={onToggleTheme}
            className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 hover:bg-neutral-100 dark:hover:bg-neutral-900 text-neutral-600 dark:text-neutral-300 transition-colors"
            title={isDark ? "Включить светлую тему" : "Включить темную тему"}
          >
            {isDark ? <Sun className="w-5 h-5 text-amber-400 animate-spin-slow" /> : <Moon className="w-5 h-5 text-violet-400" />}
          </button>

          {/* Sync indicator */}
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-2 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 flex items-center gap-1.5 shadow-sm font-sans">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            БЕЗ VPN И ПРОКСИ
          </span>
        </div>
      </div>

      {/* 2. Top Navigation Tabs */}
      <div className="flex border-b border-neutral-200 dark:border-neutral-900">
        <button
          onClick={() => {
            setActiveTab("students");
            setViewingTestDetailsId(null);
          }}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-light border-b-2 transition-all -mb-px font-sans ${
            activeTab === "students"
              ? "border-violet-400 text-violet-400 dark:border-violet-300 dark:text-violet-300"
              : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Ученики ({db.students.length})</span>
        </button>
        <button
          onClick={() => {
            setActiveTab("library");
            setSelectedStudentId(null);
            setViewingTestDetailsId(null);
          }}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-light border-b-2 transition-all -mb-px font-sans ${
            activeTab === "library"
              ? "border-violet-400 text-violet-400 dark:border-violet-300 dark:text-violet-300"
              : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Библиотека тестов ({db.tests.length})</span>
        </button>
        <button
          onClick={() => {
            setActiveTab("settings");
            setSelectedStudentId(null);
            setViewingTestDetailsId(null);
          }}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-light border-b-2 transition-all -mb-px font-sans ${
            activeTab === "settings"
              ? "border-violet-400 text-violet-400 dark:border-violet-300 dark:text-violet-300"
              : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300"
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Резервная копия и Настройки</span>
        </button>
      </div>

      {/* 3. TAB CONTENT */}

      {/* TAB A: STUDENTS MANAGEMENT */}
      {activeTab === "students" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left panel: students list */}
          <div className="lg:col-span-4 bg-white dark:bg-neutral-950 border border-neutral-200/60 dark:border-neutral-900 rounded-3xl p-5 space-y-4 shadow-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-light text-neutral-900 dark:text-neutral-100 font-sans tracking-tight">
                Кабинеты учеников
              </h3>
              <button
                onClick={() => setShowAddStudent(!showAddStudent)}
                className="p-1.5 px-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-[#1a1a38]/60 dark:hover:bg-[#202046]/80 text-neutral-800 dark:text-violet-300 font-light border border-transparent dark:border-violet-500/10 transition-all flex items-center gap-1.5 text-xs cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" /> Добавить
              </button>
            </div>

            {showAddStudent && (
              <div className="bg-neutral-50 dark:bg-neutral-900/50 p-4 rounded-2xl border border-neutral-100 dark:border-neutral-850 space-y-3">
                <input
                  type="text"
                  placeholder="ФИО ученика (напр. Иван Иванов)"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#080816]/60 text-neutral-950 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-violet-400/80 transition-all font-light"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleAddStudent}
                    disabled={!newStudentName.trim()}
                    className="flex-1 py-1.5 text-[11px] font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] disabled:opacity-50 rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    Создать кабинет
                  </button>
                  <button
                    onClick={() => setShowAddStudent(false)}
                    className="px-3 py-1.5 text-[11px] font-light text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#161633]/60 dark:text-neutral-300 rounded-lg transition-all cursor-pointer"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Поиск по ФИО..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#080816]/60 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all font-light"
              />
            </div>

            {/* Student list */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredStudents.length === 0 ? (
                <div className="text-center py-12 text-neutral-400 text-xs font-sans">
                  Ученики не найдены
                </div>
              ) : (
                filteredStudents.map((student) => {
                  const isActive = student.id === selectedStudentId;
                  const totalAssignments = student.assignedTests.length;
                  const completed = student.assignedTests.filter((t) => t.status === "completed");
                  
                  // Calculate average score for completed
                  let avgScorePercent = 0;
                  if (completed.length > 0) {
                    const totalPercent = completed.reduce((sum, current) => {
                      const total = current.totalScore || 0;
                      const max = current.maxPossibleScore || 1;
                      return sum + (total / max) * 100;
                    }, 0);
                    avgScorePercent = Math.round(totalPercent / completed.length);
                  }

                  return (
                    <div
                      key={student.id}
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setViewingTestDetailsId(null);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                        isActive
                          ? "bg-violet-950/20 border-violet-500/20 text-violet-400 dark:text-violet-300 shadow-sm"
                          : "bg-neutral-50/20 hover:bg-neutral-50 border-neutral-100 dark:border-neutral-900 text-neutral-700 dark:text-neutral-300"
                      }`}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-xs font-light leading-snug truncate">
                          {student.name}
                        </div>
                        <div className="text-[10px] text-neutral-400 mt-1 flex items-center gap-1.5 font-mono">
                          <span>Тесты: {completed.length}/{totalAssignments}</span>
                          {completed.length > 0 && (
                            <>
                              <span className="w-1 h-1 bg-neutral-300 rounded-full"></span>
                              <span className="font-light text-violet-400 dark:text-violet-300">Ср.балл: {avgScorePercent}%</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        {/* Copy Link button */}
                        <button
                          onClick={() => handleCopyLink(student.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:bg-white dark:hover:bg-neutral-900 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
                          title="Скопировать прямую ссылку без авторизации для ученика"
                        >
                          {copiedId === student.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Link className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(student.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:bg-white dark:hover:bg-neutral-900 hover:text-rose-500 transition-colors"
                          title="Удалить кабинет"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right panel: selected student workspace audits */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedStudent ? (
              <div className="bg-neutral-50/40 dark:bg-neutral-900/10 border border-dashed border-neutral-200 dark:border-neutral-900 rounded-3xl p-16 text-center text-neutral-400 text-xs">
                Выберите ученика из списка слева, чтобы открыть панель его успеваемости, просмотреть результаты тестов или выдать новые задания.
              </div>
            ) : (
              <div className="space-y-6">
                {/* A. Student header */}
                <div className="bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md border border-neutral-200/60 dark:border-violet-950/40 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <span className="text-[10px] font-light tracking-wider uppercase text-violet-400 dark:text-violet-300 font-sans">
                      Личный кабинет под управлением репетитора
                    </span>
                    <h2 className="text-xl font-light text-neutral-900 dark:text-neutral-100 font-sans mt-0.5">
                      {selectedStudent.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-[10px] text-neutral-500 bg-neutral-100 dark:bg-neutral-900 px-2 py-1 rounded-lg font-mono">
                        ID: {selectedStudent.id}
                      </span>
                      {onViewStudentCabinet && (
                        <button
                          onClick={() => onViewStudentCabinet(selectedStudent.id)}
                          className="text-[10px] font-light text-violet-500 hover:text-violet-600 dark:text-violet-300 hover:bg-violet-50/50 dark:hover:bg-violet-950/40 px-2.5 py-1 rounded-lg border border-violet-500/20 dark:border-violet-500/10 transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Войти в кабинет ученика</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleCopyLink(selectedStudent.id)}
                        className="text-[10px] font-light text-violet-500 hover:text-violet-600 dark:text-violet-300 hover:bg-violet-50/50 dark:hover:bg-violet-950/40 px-2.5 py-1 rounded-lg border border-violet-500/20 dark:border-violet-500/10 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === selectedStudent.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Скопировано!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3 h-3" />
                            <span>Скопировать прямую ссылку ученика</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Test assignment panel */}
                  <div className="flex items-center gap-2 w-full md:w-auto bg-neutral-50 dark:bg-[#0c0c22]/55 p-2 rounded-2xl border border-neutral-150 dark:border-violet-950/40">
                    <select
                      value={assignTestId}
                      onChange={(e) => setAssignTestId(e.target.value)}
                      className="px-3 py-1.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-violet-400 font-light cursor-pointer"
                    >
                      <option value="">-- Назначить тест --</option>
                      {db.tests.map((t) => (
                        <option key={t.id} value={t.id}>
                          [{t.type}] {t.title}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssignTest}
                      disabled={!assignTestId}
                      className="px-3.5 py-1.5 text-xs font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] disabled:opacity-50 rounded-xl shadow-sm hover:shadow-[0_0_15px_rgba(130,116,165,0.4)] border border-[#8c81bd]/20 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Назначить
                    </button>
                  </div>
                </div>

                {/* B. Student historical progress trend */}
                {selectedStudent.assignedTests.filter((t) => t.status === "completed").length > 0 && (
                  <div className="bg-white dark:bg-neutral-950 border border-neutral-200/60 dark:border-neutral-900 rounded-3xl p-5 shadow-sm">
                    <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-4 font-sans">
                      Динамика результатов пробников (% верных)
                    </h3>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={selectedStudent.assignedTests
                            .filter((t) => t.status === "completed")
                            .sort((a, b) => new Date(a.completedAt || "").getTime() - new Date(b.completedAt || "").getTime())
                            .map((t, idx) => {
                              const total = t.totalScore || 0;
                              const max = t.maxPossibleScore || 1;
                              const p = Math.round((total / max) * 100);
                              return {
                                name: `Тест ${idx + 1}`,
                                "%": p,
                                date: new Date(t.completedAt || "").toLocaleDateString("ru-RU")
                              };
                            })}
                          margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="tutorGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} domain={[0, 100]} />
                          <Tooltip />
                          <Area type="monotone" dataKey="%" stroke="#3b82f6" strokeWidth={1.5} fillOpacity={1} fill="url(#tutorGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Сводная таблица успеваемости по заданиям (+/-) */}
                {tutorCompletedTests.length > 0 && (
                  <div className="bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md border border-neutral-200/60 dark:border-violet-950/40 rounded-3xl p-5 shadow-sm space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider font-sans">
                        Сводная таблица успеваемости по КИМ / Заданиям (+/-)
                      </h3>
                      <p className="text-[11px] text-neutral-400 mt-0.5 font-light">
                        Прорешанные задания по датам. Зелёный (+) — верно, Красный (-) — ошибка, Жёлтый (+/-) — частично верно. Наведите на ячейку, чтобы увидеть балл.
                      </p>
                    </div>

                    <div className="overflow-x-auto border border-neutral-150 dark:border-violet-950/40 rounded-2xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-neutral-150 dark:border-violet-950/40">
                            <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap min-w-[100px]">Дата решения</th>
                            <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap min-w-[150px]">Название теста</th>
                            <th className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 text-center whitespace-nowrap min-w-[80px]">Итог (% верных)</th>
                            {tutorAllKims.map((kim) => (
                              <th key={kim} className="p-3 font-semibold text-neutral-600 dark:text-neutral-400 text-center whitespace-nowrap font-mono">
                                {kim.startsWith("Задание") ? kim.replace("Задание", "З.") : `Ким ${kim}`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tutorCompletedTests.map((test) => {
                            const dateStr = new Date(test.completedAt || "").toLocaleDateString("ru-RU");
                            const originalTest = db.tests.find((t) => t.id === test.testId);
                            const percent = test.maxPossibleScore
                              ? Math.round(((test.totalScore || 0) / test.maxPossibleScore) * 100)
                              : 0;

                            return (
                              <tr key={test.testId} className="border-b border-neutral-100 dark:border-neutral-900/40 hover:bg-neutral-50/50 dark:hover:bg-[#0c0c22]/30 transition-all">
                                <td className="p-3 font-mono text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                                  {dateStr}
                                </td>
                                <td className="p-3 text-neutral-700 dark:text-neutral-300 font-medium truncate max-w-[200px]" title={originalTest?.title || "Удаленный тест"}>
                                  {originalTest?.title || "Удаленный тест"}
                                </td>
                                <td className="p-3 text-center font-mono font-semibold whitespace-nowrap">
                                  <span className={percent >= 85 ? "text-emerald-500" : percent >= 70 ? "text-violet-400" : percent >= 50 ? "text-amber-500" : "text-rose-500"}>
                                    {test.totalScore}/{test.maxPossibleScore} ({percent}%)
                                  </span>
                                </td>
                                {tutorAllKims.map((kim) => {
                                  const q = originalTest?.questions.find((quest: any) => quest.kimNumber === kim || quest.label === kim);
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

                {/* C. Assigned tests log */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Assigned and Completed Lists */}
                  <div className={`${viewingTestDetailsId ? "md:col-span-4" : "md:col-span-12"} space-y-3`}>
                    <h3 className="text-sm font-bold text-neutral-800 dark:text-neutral-200 font-sans tracking-tight">
                      Назначенные работы ({selectedStudent.assignedTests.length})
                    </h3>

                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {selectedStudent.assignedTests.length === 0 ? (
                        <div className="text-center py-8 text-neutral-400 text-xs border border-dashed border-neutral-200 dark:border-neutral-900 rounded-2xl">
                          Назначенные работы отсутствуют
                        </div>
                      ) : (
                        selectedStudent.assignedTests.map((assigned) => {
                          const testDetails = db.tests.find((t) => t.id === assigned.testId);
                          const isCompleted = assigned.status === "completed";
                          const percent = assigned.maxPossibleScore
                            ? Math.round(((assigned.totalScore || 0) / assigned.maxPossibleScore) * 100)
                            : 0;

                          // count "хочу обсудить" flags
                          const discussCount = assigned.discussRequested
                            ? Object.values(assigned.discussRequested).filter((v) => v === true).length
                            : 0;

                          return (
                            <div
                              key={assigned.testId}
                              onClick={() => {
                                if (isCompleted) {
                                  setViewingTestDetailsId(assigned.testId);
                                }
                              }}
                              className={`p-3.5 rounded-2xl border transition-all ${
                                viewingTestDetailsId === assigned.testId
                                  ? "bg-violet-950/25 border-violet-500/20 shadow-sm"
                                  : "bg-white dark:bg-[#0c0c22]/50 border-neutral-150 dark:border-neutral-900"
                              } ${isCompleted ? "cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-850" : ""}`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase bg-neutral-100 dark:bg-neutral-900 text-neutral-500">
                                      {testDetails?.type || "ЕГЭ"}
                                    </span>
                                    <span className="text-[9px] text-neutral-400">
                                      {isCompleted ? "Сдано:" : "Выдано:"} {new Date(assigned.completedAt || assigned.assignedAt).toLocaleDateString("ru-RU")}
                                    </span>
                                  </div>

                                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 font-sans truncate">
                                    {testDetails?.title || "Тест удален"}
                                  </h4>

                                  {isCompleted ? (
                                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-neutral-500 font-medium">
                                      <span className={`${getPercentageColor(percent)} font-bold`}>
                                        Результат: {assigned.totalScore} / {assigned.maxPossibleScore}б ({percent}%)
                                      </span>
                                      {discussCount > 0 && (
                                        <span className="bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5 shrink-0 animate-pulse">
                                          <MessageSquare className="w-2.5 h-2.5" /> 💬 Обсудить ({discussCount})
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="inline-block mt-2 text-[9px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/30">
                                      {assigned.status === "started" ? "Решает сейчас..." : "Не начато"}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveAssignment(assigned.testId);
                                  }}
                                  className="p-1 rounded-md text-neutral-400 hover:text-rose-500 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                                  title="Удалить тест из кабинета ученика"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Test Audit Panel - when tutor reviews a completed trial */}
                  {viewingTestDetailsId && selectedStudent && (
                    <div className="md:col-span-8 bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-900 rounded-3xl p-5 shadow-sm space-y-4">
                      {(() => {
                        const assigned = selectedStudent.assignedTests.find((t) => t.testId === viewingTestDetailsId);
                        const testDetails = db.tests.find((t) => t.id === viewingTestDetailsId);
                        if (!assigned || !testDetails) return null;

                        const percent = assigned.maxPossibleScore
                          ? Math.round(((assigned.totalScore || 0) / assigned.maxPossibleScore) * 100)
                          : 0;

                        return (
                          <div className="space-y-4">
                            <div className="flex justify-between items-start border-b border-neutral-100 dark:border-neutral-900 pb-3">
                              <div>
                                <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-bold">
                                  Аудит прохождения теста
                                </span>
                                <h4 className="text-sm font-bold text-neutral-950 dark:text-neutral-100 font-sans mt-0.5">
                                  {testDetails.title}
                                </h4>
                              </div>
                              <button
                                onClick={() => setViewingTestDetailsId(null)}
                                className="text-xs font-semibold text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
                              >
                                Свернуть
                              </button>
                            </div>

                            {/* Metadatas */}
                            <div className="grid grid-cols-3 gap-3 bg-neutral-50 dark:bg-neutral-900/50 p-3 rounded-2xl border border-neutral-100 dark:border-neutral-850">
                              <div className="text-center">
                                <div className="text-[9px] text-neutral-400 uppercase font-semibold">Набранный балл</div>
                                <div className={`text-base font-extrabold mt-1 ${getPercentageColor(percent)} font-mono`}>
                                  {assigned.totalScore} / {assigned.maxPossibleScore}б ({percent}%)
                                </div>
                              </div>
                              <div className="text-center border-x border-neutral-150 dark:border-neutral-850">
                                <div className="text-[9px] text-neutral-400 uppercase font-semibold">Время решения</div>
                                <div className="text-base font-extrabold text-neutral-700 dark:text-neutral-300 mt-1 font-mono flex items-center justify-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                                  {formatTime(assigned.timeSpent)}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="text-[9px] text-neutral-400 uppercase font-semibold">Сворачиваний</div>
                                <div className={`text-base font-extrabold mt-1 font-mono flex items-center justify-center gap-1 ${assigned.tabFocusLossCount > 2 ? "text-rose-500" : "text-neutral-700 dark:text-neutral-300"}`}>
                                  <EyeOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                  {assigned.tabFocusLossCount}
                                </div>
                              </div>
                            </div>

                            {/* Question details table */}
                            <div className="space-y-3">
                              <h5 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                                Детальный разбор ответов
                              </h5>

                              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                                {testDetails.questions.map((q: any) => {
                                  const ans = assigned.answers[q.id];
                                  const points = assigned.scores[q.id] ?? 0;
                                  const isCorrect = points === Number(q.primaryScore);
                                  const discuss = !!assigned.discussRequested?.[q.id];

                                  // Format student's answer for rendering
                                  let formattedAns = "Нет ответа";
                                  if (ans !== undefined && ans !== null) {
                                    if (q.type === "short") {
                                      formattedAns = `"${ans}"`;
                                    } else if (q.type === "single") {
                                      formattedAns = q.options[Number(ans)] || `Вариант ${Number(ans) + 1}`;
                                    } else if (q.type === "multiple") {
                                      // list selected indices
                                      const selected = q.options
                                        .map((o: string, idx: number) => (ans[idx] ? idx + 1 : null))
                                        .filter((v: number | null) => v !== null);
                                      formattedAns = selected.length > 0 ? `Варианты: ${selected.join(", ")}` : "Ничего не выбрано";
                                    } else if (q.type === "matching") {
                                      // map matches
                                      const leftLetters = q.matchingLeft.map((_: any, idx: number) => {
                                        const rIdx = ans[idx];
                                        return `${String.fromCharCode(65 + idx)}→${rIdx !== undefined ? rIdx + 1 : "?"}`;
                                      });
                                      formattedAns = leftLetters.join(", ");
                                    }
                                  }

                                  // Format correct answer for rendering
                                  let formattedCorrect = "";
                                  if (q.type === "short") {
                                    formattedCorrect = `"${q.correctAnswer}"`;
                                  } else if (q.type === "single") {
                                    const correctIdx = q.correctOptions.findIndex((v: boolean) => v === true);
                                    formattedCorrect = q.options[correctIdx] || `Вариант ${correctIdx + 1}`;
                                  } else if (q.type === "multiple") {
                                    const selected = q.options
                                      .map((o: string, idx: number) => (q.correctOptions[idx] ? idx + 1 : null))
                                      .filter((v: number | null) => v !== null);
                                    formattedCorrect = `Варианты: ${selected.join(", ")}`;
                                  } else if (q.type === "matching") {
                                    const leftLetters = q.matchingLeft.map((_: any, idx: number) => {
                                      const rIdx = q.matchingCorrect[idx];
                                      return `${String.fromCharCode(65 + idx)}→${rIdx + 1}`;
                                    });
                                    formattedCorrect = leftLetters.join(", ");
                                  }

                                  return (
                                    <div
                                      key={q.id}
                                      className={`p-3 rounded-xl border flex flex-col gap-1 text-[11px] relative ${
                                        isCorrect
                                          ? "bg-emerald-50/20 border-emerald-100 dark:bg-emerald-950/5 dark:border-emerald-950"
                                          : points > 0
                                          ? "bg-amber-50/20 border-amber-100 dark:bg-amber-950/5 dark:border-amber-950"
                                          : "bg-rose-50/20 border-rose-100 dark:bg-rose-950/5 dark:border-rose-950"
                                      }`}
                                    >
                                      <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-1.5 font-sans font-semibold">
                                          <span className="font-mono text-[10px] text-neutral-400">КИМ {q.kimNumber}</span>
                                          <span className="text-neutral-800 dark:text-neutral-200">{q.label}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {discuss && (
                                            <span className="text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950/30 px-1.5 py-0.5 rounded-md font-bold flex items-center gap-0.5 animate-pulse border border-amber-250">
                                              💬 ХОЧЕТ ОБСУДИТЬ
                                            </span>
                                          )}
                                          <span className="font-mono font-bold text-neutral-600 dark:text-neutral-300">
                                            {points} / {q.primaryScore} б
                                          </span>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 mt-1.5 text-[10px] leading-relaxed">
                                        <div>
                                          <span className="text-neutral-400 block">Ответ ученика:</span>
                                          <span className={`font-medium ${isCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                                            {formattedAns}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-neutral-400 block">Верный ответ:</span>
                                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                            {formattedCorrect}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB B: TEST LIBRARY */}
      {activeTab === "library" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md p-5 border border-neutral-200/60 dark:border-neutral-900 rounded-3xl shadow-sm">
            <div>
              <h2 className="text-lg font-light text-neutral-900 dark:text-neutral-100 font-sans tracking-tight flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-violet-400" />
                Библиотека тестов
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Все созданные вами шаблоны тестов, которые можно в любой момент назначить любому ученику.
              </p>
            </div>
            <button
              onClick={onCreateTest}
              className="px-4 py-2.5 text-xs font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] rounded-xl shadow-[0_0_15px_rgba(130,116,165,0.3)] hover:shadow-[0_0_20px_rgba(130,116,165,0.45)] border border-[#8c81bd]/20 transition-all flex items-center gap-1.5 active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Создать новый тест
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {db.tests.length === 0 ? (
              <div className="col-span-full text-center py-16 bg-white dark:bg-[#0c0c22]/40 rounded-3xl border border-neutral-200/60 dark:border-neutral-900">
                <BookOpen className="w-12 h-12 text-violet-300 mx-auto mb-3" />
                <h4 className="text-base font-bold text-neutral-800 dark:text-neutral-200 font-sans">Библиотека пуста</h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                  Нажмите кнопку «Создать новый тест» выше, чтобы спроектировать свою первую проверочную работу по стандартам ЕГЭ/ОГЭ 2026.
                </p>
              </div>
            ) : (
              db.tests.map((test) => {
                // Calculate max score possible
                const maxPoints = test.questions.reduce((sum, q) => sum + (Number(q.primaryScore) || 1), 0);
                
                return (
                  <div
                    key={test.id}
                    className="bg-white dark:bg-[#0c0c22]/50 backdrop-blur-md border border-neutral-200 dark:border-neutral-900 hover:border-violet-500/30 dark:hover:border-violet-950/40 p-5 rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-violet-950/20 text-violet-400 dark:text-violet-300">
                          {test.type}
                        </span>
                        <span className="text-[10px] text-neutral-400 font-medium">
                          Вопросов: {test.questions.length}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-sans leading-snug">
                        {test.title}
                      </h4>

                      {test.description && (
                        <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1.5 leading-relaxed line-clamp-2">
                          {test.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-neutral-100 dark:border-neutral-900 flex justify-between items-center">
                      <span className="text-[10px] font-mono font-bold text-neutral-500">
                        Максимум: {maxPoints} баллов
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => onEditTest(test)}
                          className="px-3 py-1.5 text-[11px] font-light text-violet-400 dark:text-violet-300 hover:bg-violet-950/20 rounded-lg transition-colors"
                        >
                          Редактировать
                        </button>
                        <button
                          onClick={() => handleDeleteTest(test.id)}
                          className="p-1.5 text-neutral-400 hover:text-rose-500 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                          title="Удалить тест"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB C: BACKUPS & GENERAL INFO */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Settings Panel info */}
          <div className="md:col-span-7 bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-900 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 font-sans tracking-tight">
              Резервное копирование и Синхронизация данных
            </h3>

            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Вы указали, что ваши ученики находятся в РФ, поэтому вся платформа работает на независимой архитектуре
              <strong> без использования Firebase и сторонних прокси/VPN</strong>. Все данные хранятся на сервере в безопасном JSON хранилище,
              а также локально кэшируются в вашем браузере.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Download Backup */}
                <button
                  onClick={handleExportJSON}
                  className="flex-1 px-4 py-3 text-xs font-light text-violet-400 dark:text-violet-300 bg-violet-950/20 hover:bg-violet-950/30 border border-violet-500/20 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Скачать резервную копию базы (JSON)</span>
                </button>

                {/* Upload Backup */}
                <label className="flex-1 px-4 py-3 text-xs font-bold text-neutral-700 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-sm hover:bg-neutral-100 dark:hover:bg-neutral-850 cursor-pointer transition-all flex items-center justify-center gap-2 text-center active:scale-[0.98]">
                  <Upload className="w-4 h-4" />
                  <span>Загрузить резервную копию (JSON)</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportJSON}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-900/30 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed flex gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong>Как не потерять данные?</strong> Скачивайте резервную копию время от времени перед крупными изменениями. 
                  Этот файл содержит все ваши тесты, карточки учеников и полную историю выполненных работ с ответами. 
                  Вы сможете восстановить всю работу на любом домене (включая egedz.ru на Vercel) за секунду, просто загрузив этот файл обратно!
                </div>
              </div>
            </div>

            <div className="border-t border-neutral-100 dark:border-neutral-900 pt-5 space-y-2">
              <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-200 font-sans uppercase">
                Публикация на egedz.ru
              </h4>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                При публикации проекта на GitHub и последующем развертывании на Vercel, обязательно привяжите домен
                <strong> egedz.ru</strong> в настройках вашего проекта на Vercel. Т.к. Vercel Serverless перезапускает файловое хранилище,
                встроенная кнопка резервного копирования выше — ваш главный гарант сохранности базы тестов в облаке. 
                Также вы можете подключить облачное хранилище или PostgreSQL при желании в будущем.
              </p>
            </div>
          </div>

          {/* Right Panel: EGE/OGE Criteria Quick Reference */}
          <div className="md:col-span-5 bg-gradient-to-br from-violet-950/10 via-purple-950/5 to-transparent border border-neutral-200 dark:border-violet-950/40 rounded-3xl p-5 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider font-sans">
              Актуальные критерии ЕГЭ/ОГЭ 2026 (Русский язык)
            </h4>

            <div className="space-y-3 text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
              <div className="bg-white dark:bg-neutral-900/40 p-3 rounded-xl border border-neutral-150 dark:border-neutral-850">
                <strong className="text-neutral-900 dark:text-neutral-200 block mb-1">Оценивание ЕГЭ 2026:</strong>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Задания 1-7, 9-25 дают по 1 первичному баллу за правильный ответ.</li>
                  <li>Задание 8 (синтаксические нормы) — 2 балла (1 ошибка = 1 балл, 2+ ошибки = 0 баллов).</li>
                  <li>Задание 26 (средства выразительности) — 3 балла (оценивается пропорционально количеству верных цифр).</li>
                </ul>
              </div>

              <div className="bg-white dark:bg-neutral-900/40 p-3 rounded-xl border border-neutral-150 dark:border-neutral-850">
                <strong className="text-neutral-900 dark:text-neutral-200 block mb-1">Оценивание ОГЭ 2026:</strong>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Задания тестовой части 2-12 оцениваются в 1 первичный балл каждое.</li>
                  <li>Общая шкала перевода баллов за тест переводится в оценку от 2 до 5.</li>
                </ul>
              </div>

              <div className="bg-white dark:bg-neutral-900/40 p-3 rounded-xl border border-neutral-150 dark:border-neutral-850 text-neutral-500 font-medium">
                🔒 <strong>Защита от списывания:</strong> ученик не сможет узнать верные ответы, инспектируя исходный код веб-страницы. Наше API скрывает правильные ответы до того момента, пока работа не будет сдана на проверку.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
