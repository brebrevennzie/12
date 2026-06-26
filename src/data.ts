import { Test, Student } from "./types";

export const DEFAULT_TESTS: Test[] = [
  {
    id: "test-ege-1",
    title: "ЕГЭ Русский язык 2026: Вариант №1",
    description: "Комплексный тренировочный вариант в соответствии с демоверсией ЕГЭ 2026 года. Разделы: Орфоэпия, Пунктуация, Грамматика.",
    type: "EGE",
    questions: [
      {
        id: "q-ege-1",
        type: "short",
        kimNumber: "4",
        label: "Задание 4 (Ударения)",
        primaryScore: 1,
        correctAnswer: "красивее/обострить",
        options: [],
        correctOptions: [],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      },
      {
        id: "q-ege-2",
        type: "single",
        kimNumber: "5",
        label: "Задание 5 (Паронимы)",
        primaryScore: 1,
        correctAnswer: "",
        options: [
          "Исполнительный лист был предъявлен вовремя.",
          "Глиняный кувшин стоял на окне.",
          "Вражеская оборона была сломлена.",
          "Он одел пальто и поспешил на улицу."
        ],
        correctOptions: [false, false, false, true],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      },
      {
        id: "q-ege-3",
        type: "multiple",
        kimNumber: "9",
        label: "Задание 9 (Правописание корней)",
        primaryScore: 1,
        correctAnswer: "",
        options: [
          "р..стение, выр..щенный, пол..жить (А-А-О)",
          "прик..саться, изл..гать, заг..релый (А-А-О)",
          "зам..реть, ст..лить, соб..рать (И-И-И)",
          "пл..вец, з..ря, укл..няться (О-А-О)"
        ],
        correctOptions: [true, true, false, false],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      },
      {
        id: "q-ege-4",
        type: "matching",
        kimNumber: "8",
        label: "Задание 8 (Грамматические ошибки)",
        primaryScore: 2,
        correctAnswer: "",
        options: [],
        correctOptions: [],
        matchingLeft: [
          "А) Нарушение связи между подлежащим и сказуемым",
          "Б) Ошибка в построении предложения с деепричастным оборотом",
          "В) Неправильное употребление падежной формы существительного с предлогом"
        ],
        matchingRight: [
          "1) Благодаря хорошей погоде мы отлично отдохнули.",
          "2) Все, кто пришёл на занятие, получили пользу.",
          "3) Те, кто опоздал на лекцию, был очень расстроен.",
          "4) Подъезжая к станции, у меня слетела шляпа."
        ],
        matchingCorrect: [2, 3, 0] // А -> 3 (index 2), Б -> 4 (index 3), В -> 1 (index 0 - вопреки чему, благодаря чему)
      }
    ]
  },
  {
    id: "test-oge-1",
    title: "ОГЭ Русский язык 2026: Тест №1",
    description: "Тематический тест по пунктуации (задания 2-12) для подготовки к ОГЭ 2026 года.",
    type: "OGE",
    questions: [
      {
        id: "q-oge-1",
        type: "short",
        kimNumber: "3",
        label: "Задание 3 (Пунктуационный анализ)",
        primaryScore: 1,
        correctAnswer: "135/1,3,5/1 3 5",
        options: [],
        correctOptions: [],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      },
      {
        id: "q-oge-2",
        type: "multiple",
        kimNumber: "4",
        label: "Задание 4 (Синтаксический анализ)",
        primaryScore: 1,
        correctAnswer: "",
        options: [
          "Предложение 1 — простое двусоставное.",
          "Предложение 2 содержит составное именное сказуемое.",
          "Предложение 3 — односоставное безличное.",
          "Предложение 4 осложнено вводным словом."
        ],
        correctOptions: [false, true, true, false],
        matchingLeft: [],
        matchingRight: [],
        matchingCorrect: []
      }
    ]
  }
];

export const DEFAULT_STUDENTS: Student[] = [
  {
    id: "student-ivan",
    name: "Иван Иванов",
    assignedTests: [
      {
        testId: "test-ege-1",
        status: "completed",
        assignedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        startedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000 + 100).toISOString(),
        completedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000 + 1800 * 1000).toISOString(),
        timeSpent: 1420, // 23 mins
        tabFocusLossCount: 3,
        answers: {
          "q-ege-1": "красивее",
          "q-ege-2": "3", // "Он одел пальто..." is index 3
          "q-ege-3": [true, false, false, false], // partially wrong
          "q-ege-4": [2, 3, 0] // matching answers
        },
        scores: {
          "q-ege-1": 1,
          "q-ege-2": 1,
          "q-ege-3": 0,
          "q-ege-4": 2
        },
        discussRequested: {
          "q-ege-3": true
        },
        totalScore: 4,
        maxPossibleScore: 5
      },
      {
        testId: "test-oge-1",
        status: "assigned",
        assignedAt: new Date().toISOString(),
        tabFocusLossCount: 0,
        answers: {},
        scores: {},
        discussRequested: {}
      }
    ]
  },
  {
    id: "student-anna",
    name: "Анна Смирнова",
    assignedTests: [
      {
        testId: "test-oge-1",
        status: "completed",
        assignedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        startedAt: new Date(Date.now() - 24 * 3600 * 1000 + 200).toISOString(),
        completedAt: new Date(Date.now() - 24 * 3600 * 1000 + 1200 * 1000).toISOString(),
        timeSpent: 850,
        tabFocusLossCount: 0,
        answers: {
          "q-oge-1": "135",
          "q-oge-2": [false, true, true, false]
        },
        scores: {
          "q-oge-1": 1,
          "q-oge-2": 1
        },
        discussRequested: {},
        totalScore: 2,
        maxPossibleScore: 2
      }
    ]
  }
];
