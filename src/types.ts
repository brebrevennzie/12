export type QuestionType = 'short' | 'single' | 'multiple' | 'matching';

export interface Question {
  id: string;
  type: QuestionType;
  kimNumber: string; // № в КИМ (например, 1-26 для ЕГЭ, 2-12 для ОГЭ)
  label: string; // Номер или подпись (например, "Задание 1")
  primaryScore: number; // Первичные баллы
  correctAnswer: string; // Для короткого ответа (может содержать варианты через "/")
  options: string[]; // Для одиночного/множественного выбора
  correctOptions: boolean[]; // true для правильных вариантов
  matchingLeft: string[]; // Строки слева для соответствия
  matchingRight: string[]; // Варианты справа для соответствия
  matchingCorrect: number[]; // Индексы правильных ответов справа для каждой левой строки
}

export interface Test {
  id: string;
  title: string;
  description: string;
  type: 'EGE' | 'OGE'; // ЕГЭ или ОГЭ
  questions: Question[];
}

export interface AssignedTest {
  testId: string;
  status: 'assigned' | 'started' | 'completed';
  assignedAt: string;
  startedAt?: string;
  completedAt?: string;
  timeSpent?: number; // в секундах
  tabFocusLossCount: number; // количество сворачиваний вкладки
  answers: Record<string, any>; // id вопроса -> ответ ученика
  scores: Record<string, number>; // id вопроса -> выставленные баллы за ответ
  discussRequested: Record<string, boolean>; // id вопроса -> хочет ли обсудить
  totalScore?: number;
  maxPossibleScore?: number;
  testDetails?: Test | null;
}

export interface Student {
  id: string;
  name: string;
  assignedTests: AssignedTest[];
}

export interface Database {
  tests: Test[];
  students: Student[];
}
