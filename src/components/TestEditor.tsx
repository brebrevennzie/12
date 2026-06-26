import React, { useState } from "react";
import { Question, QuestionType, Test } from "../types";
import { Plus, Trash2, X, AlertTriangle } from "lucide-react";

interface TestEditorProps {
  onSave: (test: Test) => void;
  onCancel: () => void;
  initialTest?: Test | null;
}

export default function TestEditor({ onSave, onCancel, initialTest }: TestEditorProps) {
  const [title, setTitle] = useState(initialTest?.title || "");
  const [description, setDescription] = useState(initialTest?.description || "");
  const [type, setType] = useState<"EGE" | "OGE">(initialTest?.type || "EGE");
  const [questions, setQuestions] = useState<Question[]>(
    initialTest?.questions || [
      {
        id: "q-init-1",
        type: "short",
        kimNumber: "1",
        label: "Задание 1",
        primaryScore: 1,
        correctAnswer: "",
        options: [],
        correctOptions: [],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      }
    ]
  );

  // Add a new question to the list
  const addQuestion = (qType: QuestionType) => {
    let nextKim = "1";
    if (questions.length > 0) {
      const lastKim = parseInt(questions[questions.length - 1].kimNumber);
      if (!isNaN(lastKim)) {
        nextKim = String(lastKim + 1);
      }
    } else {
      if (type === "OGE") nextKim = "2"; // OGE defaults to tasks 2-12
    }

    const newQ: Question = {
      id: "q-" + Date.now() + Math.random().toString(36).substring(2, 5),
      type: qType,
      kimNumber: nextKim,
      label: `Задание ${questions.length + 1}`,
      primaryScore: qType === "matching" ? 2 : 1, // standard matching gets 2 points
      correctAnswer: "",
      options: qType === "single" || qType === "multiple" ? ["Вариант 1", "Вариант 2"] : [],
      correctOptions: qType === "single" ? [true, false] : qType === "multiple" ? [true, false] : [],
      matchingLeft: qType === "matching" ? ["Строка слева 1", "Строка слева 2"] : [],
      matchingRight: qType === "matching" ? ["Справа 1", "Справа 2"] : [],
      matchingCorrect: qType === "matching" ? [0, 1] : []
    };

    setQuestions([...questions, newQ]);
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id: string, fields: Partial<Question>) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === id) {
          return { ...q, ...fields };
        }
        return q;
      })
    );
  };

  const addOption = (qId: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedOptions = [...q.options, `Вариант ${q.options.length + 1}`];
    const updatedCorrect = [...q.correctOptions, false];
    updateQuestion(qId, { options: updatedOptions, correctOptions: updatedCorrect });
  };

  const removeOption = (qId: string, index: number) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedOptions = q.options.filter((_, i) => i !== index);
    const updatedCorrect = q.correctOptions.filter((_, i) => i !== index);
    updateQuestion(qId, { options: updatedOptions, correctOptions: updatedCorrect });
  };

  const updateOptionText = (qId: string, index: number, value: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updated = [...q.options];
    updated[index] = value;
    updateQuestion(qId, { options: updated });
  };

  const toggleOptionCorrect = (qId: string, index: number) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    let updated: boolean[];
    if (q.type === "single") {
      updated = q.correctOptions.map((_, i) => i === index);
    } else {
      updated = [...q.correctOptions];
      updated[index] = !updated[index];
    }
    updateQuestion(qId, { correctOptions: updated });
  };

  // Matching-specific helpers
  const addMatchingLeft = (qId: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedLeft = [...q.matchingLeft, `Строка слева ${q.matchingLeft.length + 1}`];
    const updatedCorrect = [...q.matchingCorrect, 0];
    updateQuestion(qId, { matchingLeft: updatedLeft, matchingCorrect: updatedCorrect });
  };

  const removeMatchingLeft = (qId: string, index: number) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedLeft = q.matchingLeft.filter((_, i) => i !== index);
    const updatedCorrect = q.matchingCorrect.filter((_, i) => i !== index);
    updateQuestion(qId, { matchingLeft: updatedLeft, matchingCorrect: updatedCorrect });
  };

  const updateMatchingLeftText = (qId: string, index: number, value: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updated = [...q.matchingLeft];
    updated[index] = value;
    updateQuestion(qId, { matchingLeft: updated });
  };

  const updateMatchingCorrectIndex = (qId: string, leftIndex: number, rightValueIndex: number) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updated = [...q.matchingCorrect];
    updated[leftIndex] = rightValueIndex;
    updateQuestion(qId, { matchingCorrect: updated });
  };

  const addMatchingRight = (qId: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedRight = [...q.matchingRight, `Справа ${q.matchingRight.length + 1}`];
    updateQuestion(qId, { matchingRight: updatedRight });
  };

  const removeMatchingRight = (qId: string, index: number) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updatedRight = q.matchingRight.filter((_, i) => i !== index);
    
    // adjust correction references if an option was removed
    const updatedCorrect = q.matchingCorrect.map((correctIdx) => {
      if (correctIdx === index) return 0; // fallback to first
      if (correctIdx > index) return correctIdx - 1;
      return correctIdx;
    });
    
    updateQuestion(qId, { matchingRight: updatedRight, matchingCorrect: updatedCorrect });
  };

  const updateMatchingRightText = (qId: string, index: number, value: string) => {
    const q = questions.find((q) => q.id === qId);
    if (!q) return;
    const updated = [...q.matchingRight];
    updated[index] = value;
    updateQuestion(qId, { matchingRight: updated });
  };

  // Final Publish function
  const handlePublish = () => {
    if (!title.trim()) {
      alert("Пожалуйста, укажите название проверочной работы");
      return;
    }
    if (questions.length === 0) {
      alert("Добавьте хотя бы одно задание в тест");
      return;
    }

    const test: Test = {
      id: initialTest?.id || "test-" + Date.now(),
      title: title.trim(),
      description: description.trim(),
      type,
      questions
    };

    onSave(test);
  };

  const getTypeName = (type: QuestionType) => {
    switch (type) {
      case "short":
        return "короткий ответ";
      case "single":
        return "один вариант";
      case "multiple":
        return "несколько вариантов";
      case "matching":
        return "соответствие";
    }
  };

  return (
    <div id="test-editor-container" className="rounded-3xl border border-neutral-200 dark:border-neutral-900/60 bg-white dark:bg-neutral-950/40 backdrop-blur-md p-6 md:p-8 shadow-xl">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-light text-neutral-900 dark:text-neutral-100 font-sans tracking-tight">
            {initialTest ? "Редактировать тест" : "Новый тест"}
          </h2>
          <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-1.5 max-w-2xl font-light">
            Добавьте задания: впишите текст вопроса, варианты ответов или правильный ответ словом. Ученик увидит только сами задания.
          </p>
        </div>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900/50 transition-colors"
          title="Закрыть"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-6">
        {/* Work settings */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
              Название проверочной работы
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название теста (например, ЕГЭ англ. — Вариант 3)"
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800/80 bg-neutral-50 dark:bg-[#080816]/60 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-600 focus:outline-none focus:border-violet-400/80 focus:ring-1 focus:ring-violet-400/30 transition-all text-sm font-light"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
              Краткое описание / инструкция
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Правила пунктуации в сложном предложении..."
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-neutral-800/80 bg-neutral-50 dark:bg-[#080816]/60 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-600 focus:outline-none focus:border-violet-400/80 focus:ring-1 focus:ring-violet-400/30 transition-all text-sm font-light"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
              Формат оценивания (ОГЭ/ЕГЭ)
            </label>
            <div className="grid grid-cols-2 p-1 bg-neutral-100 dark:bg-[#080816]/60 border border-transparent dark:border-neutral-800/40 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setType("EGE")}
                className={`py-2 text-xs font-light rounded-lg transition-all cursor-pointer ${
                  type === "EGE"
                    ? "bg-white dark:bg-[#1a1a36]/80 text-violet-400 dark:text-violet-300 shadow-sm border border-transparent dark:border-violet-500/20"
                    : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300"
                }`}
              >
                ЕГЭ (100 баллов)
              </button>
              <button
                type="button"
                onClick={() => setType("OGE")}
                className={`py-2 text-xs font-light rounded-lg transition-all cursor-pointer ${
                  type === "OGE"
                    ? "bg-white dark:bg-[#1a1a36]/80 text-violet-400 dark:text-violet-300 shadow-sm border border-transparent dark:border-violet-500/20"
                    : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                ОГЭ (Оценка 2-5)
              </button>
            </div>
          </div>
        </div>

        {/* Task list */}
        <div>
          <div className="flex justify-between items-center mb-4 border-b border-neutral-100 dark:border-neutral-900 pb-3">
            <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 font-sans">
              Список заданий ({questions.length})
            </h3>
          </div>

          <div className="space-y-6">
            {questions.map((q, qIndex) => (
              <div
                key={q.id}
                className="group relative rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c22]/40 backdrop-blur-md p-5 shadow-sm transition-all hover:border-violet-500/30 dark:hover:border-violet-950/40"
              >
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-light text-neutral-900 dark:text-neutral-100">
                      Задание {qIndex + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-light bg-violet-950/20 text-violet-400 dark:text-violet-300">
                      {getTypeName(q.type)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeQuestion(q.id)}
                    className="text-xs font-medium text-rose-500 hover:text-rose-600 transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Удалить
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                      № в КИМ
                    </label>
                    <input
                      type="text"
                      value={q.kimNumber}
                      onChange={(e) => updateQuestion(q.id, { kimNumber: e.target.value })}
                      placeholder="Например: 8"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all font-mono"
                    />
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                      Номер или подпись (например: 1)
                    </label>
                    <input
                      type="text"
                      value={q.label}
                      onChange={(e) => updateQuestion(q.id, { label: e.target.value })}
                      placeholder="Задание 1"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                      Первичные баллы
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={q.primaryScore}
                      onChange={(e) => updateQuestion(q.id, { primaryScore: Math.max(1, Number(e.target.value)) })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                    />
                  </div>
                </div>

                {/* Question Inputs based on its Type */}

                {/* 1. Short answer */}
                {q.type === "short" && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                      Правильный ответ (регистр не важен)
                    </label>
                    <input
                      type="text"
                      value={q.correctAnswer}
                      onChange={(e) => updateQuestion(q.id, { correctAnswer: e.target.value })}
                      placeholder="ваза/искусство"
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 font-mono focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                    />
                    <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 flex items-center gap-1 font-sans">
                      <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                      Если вариантов правильных ответов несколько, введите их через косую черту "/". Регистр и порядок букв при проверке игнорируется.
                    </p>
                  </div>
                )}

                {/* 2. Single selection / 3. Multiple selection */}
                {(q.type === "single" || q.type === "multiple") && (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1">
                      Варианты ответа (отметьте верный):
                    </label>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type={q.type === "single" ? "radio" : "checkbox"}
                            name={`correct-ans-${q.id}`}
                            checked={!!q.correctOptions[oIdx]}
                            onChange={() => toggleOptionCorrect(q.id, oIdx)}
                            className="w-4 h-4 text-violet-500 focus:ring-violet-400 border-neutral-300 rounded cursor-pointer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updateOptionText(q.id, oIdx, e.target.value)}
                            placeholder={`Вариант ${oIdx + 1}`}
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                          />
                          {q.options.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeOption(q.id, oIdx)}
                              className="text-neutral-400 hover:text-rose-500 p-1 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addOption(q.id)}
                      className="text-xs font-light text-violet-400 dark:text-violet-300 hover:text-violet-300 transition-colors flex items-center gap-1 mt-2 px-1 py-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      + Вариант
                    </button>
                  </div>
                )}

                {/* 4. Matching */}
                {q.type === "matching" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2">
                        Для каждой строки слева выберите правильную строку справа:
                      </label>
                      <div className="space-y-3">
                        {q.matchingLeft.map((leftVal, lIdx) => (
                          <div key={lIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                            <div className="md:col-span-7 flex items-center gap-2">
                              <span className="text-xs font-mono text-neutral-400 dark:text-neutral-500 w-5">
                                {String.fromCharCode(65 + lIdx)})
                              </span>
                              <input
                                type="text"
                                value={leftVal}
                                onChange={(e) => updateMatchingLeftText(q.id, lIdx, e.target.value)}
                                placeholder={`Строка слева ${lIdx + 1}`}
                                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                              />
                            </div>
                            <div className="md:col-span-4 flex items-center gap-2">
                              <span className="text-xs text-neutral-400 dark:text-neutral-500 font-medium font-sans">
                                →
                              </span>
                              <select
                                value={q.matchingCorrect[lIdx] ?? 0}
                                onChange={(e) => updateMatchingCorrectIndex(q.id, lIdx, Number(e.target.value))}
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all font-medium cursor-pointer"
                              >
                                {q.matchingRight.map((rVal, rIdx) => (
                                  <option key={rIdx} value={rIdx}>
                                    {rIdx + 1}) {rVal.substring(0, 30)}{rVal.length > 30 ? "..." : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="md:col-span-1 flex justify-end">
                              {q.matchingLeft.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeMatchingLeft(q.id, lIdx)}
                                  className="text-neutral-400 hover:text-rose-500 p-1 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => addMatchingLeft(q.id)}
                        className="text-xs font-light text-violet-400 dark:text-violet-300 hover:text-violet-300 transition-colors flex items-center gap-1 mt-2.5 px-1 py-0.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        + Строка слева
                      </button>
                    </div>

                    <div className="border-t border-neutral-100 dark:border-neutral-900 pt-3">
                      <label className="block text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2">
                        Варианты справа:
                      </label>
                      <div className="space-y-2">
                        {q.matchingRight.map((rightVal, rIdx) => (
                          <div key={rIdx} className="flex items-center gap-2">
                            <span className="text-xs font-mono text-neutral-400 dark:text-neutral-500 w-5">
                              {rIdx + 1})
                            </span>
                            <input
                              type="text"
                              value={rightVal}
                              onChange={(e) => updateMatchingRightText(q.id, rIdx, e.target.value)}
                              placeholder={`Справа ${rIdx + 1}`}
                              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-violet-400 transition-all"
                            />
                            {q.matchingRight.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeMatchingRight(q.id, rIdx)}
                                className="text-neutral-400 hover:text-rose-500 p-1 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => addMatchingRight(q.id)}
                        className="text-xs font-light text-violet-400 dark:text-violet-300 hover:text-violet-300 transition-colors flex items-center gap-1 mt-2.5 px-1 py-0.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        + Вариант справа
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add question type buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-neutral-50 dark:bg-[#08081a]/40 p-4 rounded-xl border border-neutral-100 dark:border-neutral-900/60">
          <button
            type="button"
            onClick={() => addQuestion("short")}
            className="px-3 py-2.5 text-xs font-light text-neutral-700 dark:text-neutral-200 bg-white dark:bg-[#0c0c22]/50 border border-neutral-200 dark:border-[#23234d]/60 hover:border-violet-400/50 hover:text-white dark:hover:bg-[#151536]/70 rounded-lg shadow-sm transition-all text-center cursor-pointer"
          >
            + Короткий ответ
          </button>
          <button
            type="button"
            onClick={() => addQuestion("single")}
            className="px-3 py-2.5 text-xs font-light text-neutral-700 dark:text-neutral-200 bg-white dark:bg-[#0c0c22]/50 border border-neutral-200 dark:border-[#23234d]/60 hover:border-violet-400/50 hover:text-white dark:hover:bg-[#151536]/70 rounded-lg shadow-sm transition-all text-center cursor-pointer"
          >
            + Один вариант
          </button>
          <button
            type="button"
            onClick={() => addQuestion("multiple")}
            className="px-3 py-2.5 text-xs font-light text-neutral-700 dark:text-neutral-200 bg-white dark:bg-[#0c0c22]/50 border border-neutral-200 dark:border-[#23234d]/60 hover:border-violet-400/50 hover:text-white dark:hover:bg-[#151536]/70 rounded-lg shadow-sm transition-all text-center cursor-pointer"
          >
            + Несколько вариантов
          </button>
          <button
            type="button"
            onClick={() => addQuestion("matching")}
            className="px-3 py-2.5 text-xs font-light text-neutral-700 dark:text-neutral-200 bg-white dark:bg-[#0c0c22]/50 border border-neutral-200 dark:border-[#23234d]/60 hover:border-violet-400/50 hover:text-white dark:hover:bg-[#151536]/70 rounded-lg shadow-sm transition-all text-center cursor-pointer"
          >
            + Соответствие
          </button>
        </div>

        {/* Footer controls */}
        <div className="flex justify-end gap-3 border-t border-neutral-100 dark:border-neutral-900 pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 text-xs font-light text-neutral-600 dark:text-neutral-300 bg-transparent dark:bg-[#0c0c22]/40 border border-transparent dark:border-[#23234d]/50 hover:bg-neutral-100 dark:hover:bg-[#151532]/60 rounded-xl transition-all cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="px-6 py-2.5 text-xs font-light text-white bg-gradient-to-r from-[#8c81bd] to-[#6b699c] hover:from-[#998ecb] hover:to-[#7573aa] rounded-xl shadow-[0_0_20px_rgba(130,116,165,0.35)] hover:shadow-[0_0_25px_rgba(130,116,165,0.5)] border border-[#8c81bd]/30 transition-all active:scale-[0.98] cursor-pointer"
          >
            Сохранить тест
          </button>
        </div>
      </div>
    </div>
  );
}
