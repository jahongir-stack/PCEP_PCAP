"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "uz" | "ru" | "en";

const STORAGE_KEY = "pycert_lang";

export const translations = {
  uz: {
    // Navbar
    navSubtitle: "PCEP & PCAP Simulyatori",
    navPcep: "PCEP",
    navPcap: "PCAP",
    navDashboard: "Statistika",
    navHistory: "Tarix",

    // Home page
    heroBadge: "Rasmiy darajadagi sertifikat simulyatori",
    heroTitle: "PYTHON CERTIFICATION MOCK EXAM",
    heroSubtitle: "Real imtihon muhitida PCEP va PCAP Python sertifikatlariga tayyorlaning.",
    pcepBadge: "Boshlang‘ich daraja",
    pcepTitle: "PCEP™ – Certified Entry-Level Python Programmer",
    pcepDesc:
      "Python dasturlash asoslari, ma’lumot turlari, boshqaruv oqimi, to‘plamlar, funksiyalar va istisnolar.",
    pcapBadge: "O‘rta daraja",
    pcapTitle: "PCAP™ – Certified Associate Python Programmer",
    pcapDesc:
      "Modullar va paketlar, istisnolar, satrlar, obyektga yo‘naltirilgan dasturlash (OOP) va generatorlar.",
    questionsLabel: "Savollar",
    durationLabel: "Vaqt",
    passMarkLabel: "O‘tish bali",
    poolLabel: "Baza",
    activeSuffix: "ta faol",
    minSuffix: "daq",
    startMockExam: "Testni boshlash",
    completedLabel: "Tugatilgan:",
    bestScoreLabel: "Eng yaxshi natija:",
    passRateLabel: "O‘tish foizi:",
    openDashboard: "Statistikani ochish",
    examHistory: "Imtihon tarixi",
    bottomBannerText:
      "Tasodifiy saralangan savollar, aniq taymer va yakuniy batafsil savol tahlili.",

    // Exam Setup View
    loadingConfig: "Imtihon sozlamalari yuklanmoqda...",
    certExamSetup: "Sertifikat imtihonini sozlash",
    pcepFull: "PCEP — Certified Entry-Level Python Programmer",
    pcapFull: "PCAP — Certified Associate Python Programmer",
    activeSessionDetected: "Tugallanmagan imtihon topildi:",
    activeSessionDesc: "Sizda hali topshirilmagan faol imtihon mavjud.",
    resumeSession: "Davom ettirish",
    examQuestions: "Imtihon savollari",
    duration: "Davomiyligi",
    passingScore: "O‘tish bali",
    questionPool: "Savollar bazasi",
    topicFilterTitle: "Mavzular bo‘yicha saralash (Ixtiyoriy)",
    topicFilterDesc:
      "Barcha mavzulardan tasodifiy savollar tushishi uchun tanlamay qoldiring yoki kerakli mavzularni belgilang.",
    backToHome: "Bosh sahifaga",
    continueToInstructions: "Yo‘riqnomaga o‘tish",

    // Instructions
    loadingInstructions: "Yo‘riqnoma yuklanmoqda...",
    instructionsTitle: "Imtihon qoidalari va yo‘riqnomasi",
    instructionsSubtitle: "Boshlashdan oldin quyidagi shartlar bilan tanishing.",
    ruleDuration: "Vaqt chegarasi:",
    ruleDurationDesc: "Taymer tugashi bilan imtihon avtomatik yakunlanadi.",
    ruleFullscreen: "To‘liq ekran va kuzatuv:",
    ruleFullscreenDesc:
      "Imtihon to‘liq ekranda o‘tadi. Boshqa oynaga o‘tish yoki chiqish qoidabuzarlik sifatida qayd etiladi.",
    ruleRandom: "Tasodifiy tartib:",
    ruleRandomDesc: "Savollar va javob variantlari har safar tasodifiy tartibda beriladi.",
    ruleResults: "Natija va tahlil:",
    ruleResultsDesc:
      "Yakunida umumiy ball, mavzular bo‘yicha natija va har bir savolning batafsil tahlili ko‘rsatiladi.",
    agreeCheckbox: "Men imtihon qoidalari bilan tanishdim va boshlashga tayyorman.",
    startExamNow: "Imtihonni boshlash",
    startingExam: "Boshlanmoqda...",
    backToSetup: "Orqaga",

    // Active Exam
    loadingSession: "Imtihon yuklanmoqda...",
    questionOf: "Savol",
    of: "/",
    answered: "Javob berilgan",
    unanswered: "Javobsiz",
    flagged: "Belgilangan",
    flagQuestion: "Belgilash",
    flaggedQuestion: "Belgilangan",
    previous: "Oldingi",
    next: "Keyingi",
    reviewAll: "Barchasini ko‘rish",
    submitExam: "Testni yakunlash",
    saving: "Saqlanmoqda...",
    saved: "Saqlandi",
    enterFullscreen: "To‘liq ekran",
    exitFullscreen: "Kichik ekran",
    multipleSelectHint: "Bir nechta javobni tanlang",
    singleSelectHint: "Bitta to‘g‘ri javobni tanlang",
    warningTitle: "Ogohlantirish",
    acknowledgeContinue: "Tushunarli, davom etish",
    terminatedTitle: "Imtihon yakunlandi",
    viewResults: "Natijani ko‘rish",
    questionNavigator: "Savollar xaritasi",
    close: "Yopish",

    // Submit confirmation
    loadingSummary: "Ma’lumotlar yuklanmoqda...",
    submitTitle: "Imtihonni yakunlaysizmi?",
    submitDesc:
      "Topshirishdan oldin holatni tekshiring. Yakunlaganingizdan keyin javoblarni o‘zgartirib bo‘lmaydi.",
    returnToExam: "Imtihonga qaytish",
    confirmSubmit: "Ha, yakunlash",
    submitting: "Hisoblanmoqda...",

    // Results
    calculatingResults: "Natijalar hisoblanmoqda...",
    passedBadge: "MUVAFFAQIYATLI O‘TDI",
    failedBadge: "O‘TA OLMADI",
    scoreLabel: "Natija",
    correctLabel: "To‘g‘ri",
    incorrectLabel: "Noto‘g‘ri",
    timeSpentLabel: "Sarflangan vaqt",
    violationsLabel: "Qoidabuzarliklar",
    topicPerformanceTitle: "Mavzular bo‘yicha natija",
    viewAnalysis: "Batafsil tahlilni ko‘rish",
    retakeExam: "Qayta topshirish",
    viewHistory: "Tarixni ko‘rish",

    // Analysis
    backToResults: "Natijalar sahifasiga qaytish",
    detailedAnalysisTitle: "Batafsil savollar tahlili",
    tabAll: "Barchasi",
    tabIncorrect: "Noto‘g‘ri",
    tabCorrect: "To‘g‘ri",
    tabUnanswered: "Javobsiz",
    yourAnswer: "Sizning javobingiz",
    correctAnswer: "To‘g‘ri javob",
    noAnswerSelected: "Javob tanlanmagan",
    explanationLabel: "Tushuntirish",
    noQuestionsInFilter: "Bu bo‘limda savollar yo‘q.",

    // Dashboard & History
    loadingDashboard: "Statistika yuklanmoqda...",
    welcomeBack: "Xush kelibsiz",
    dashboardSubtitle: "PCEP va PCAP tayyorgarlik statistikangiz.",
    totalCompleted: "Jami topshirilgan",
    bestScore: "Eng yuqori ball",
    averageScore: "O‘rtacha ball",
    passRate: "O‘tish foizi",
    recentActivity: "So‘nggi natijalar",
    noExamsYet: "Hali birorta test topshirilmagan.",
    takeFirstExam: "Birinchi testni topshirish",
    historyTitle: "Imtihon tarixi",
    historySubtitle: "Barcha topshirilgan PCEP va PCAP testlaringiz ro‘yxati.",
    filterAll: "Barchasi",
    dateCol: "Sana",
    examCol: "Imtihon",
    scoreCol: "Ball",
    statusCol: "Holat",
    timeCol: "Vaqt",
    actionCol: "Amal",
    viewResultBtn: "Natija",
    passedStatus: "O‘tdi",
    failedStatus: "O‘tmadi",
  },
  ru: {
    navSubtitle: "Симулятор PCEP и PCAP",
    navPcep: "PCEP",
    navPcap: "PCAP",
    navDashboard: "Статистика",
    navHistory: "История",

    heroBadge: "Симулятор официальной сертификации",
    heroTitle: "PYTHON CERTIFICATION MOCK EXAM",
    heroSubtitle: "Подготовьтесь к сертификации Python PCEP и PCAP в условиях реального экзамена.",
    pcepBadge: "Начальный уровень",
    pcepTitle: "PCEP™ – Certified Entry-Level Python Programmer",
    pcepDesc:
      "Основы программирования на Python, типы данных, потоки управления, коллекции, функции и исключения.",
    pcapBadge: "Продвинутый уровень",
    pcapTitle: "PCAP™ – Certified Associate Python Programmer",
    pcapDesc:
      "Модули и пакеты, исключения, строки, объектно-ориентированное программирование (ООП) и генераторы.",
    questionsLabel: "Вопросы",
    durationLabel: "Время",
    passMarkLabel: "Проходной",
    poolLabel: "База",
    activeSuffix: "активных",
    minSuffix: "мин",
    startMockExam: "Начать тест",
    completedLabel: "Пройдено:",
    bestScoreLabel: "Лучший результат:",
    passRateLabel: "Успешность:",
    openDashboard: "Открыть статистику",
    examHistory: "История экзаменов",
    bottomBannerText:
      "Случайная выборка вопросов, точный таймер и подробный разбор каждого вопроса.",

    loadingConfig: "Загрузка настроек экзамена...",
    certExamSetup: "Настройка экзамена",
    pcepFull: "PCEP — Certified Entry-Level Python Programmer",
    pcapFull: "PCAP — Certified Associate Python Programmer",
    activeSessionDetected: "Обнаружена незавершённая сессия:",
    activeSessionDesc: "У вас есть активный экзамен, который ещё не завершён.",
    resumeSession: "Продолжить",
    examQuestions: "Вопросов в тесте",
    duration: "Длительность",
    passingScore: "Проходной балл",
    questionPool: "База вопросов",
    topicFilterTitle: "Фильтр по темам (необязательно)",
    topicFilterDesc:
      "Оставьте пустым для случайных вопросов по всем темам или выберите нужные темы.",
    backToHome: "На главную",
    continueToInstructions: "Перейти к инструкции",

    loadingInstructions: "Загрузка инструкции...",
    instructionsTitle: "Правила и инструкция к экзамену",
    instructionsSubtitle: "Ознакомьтесь с условиями перед началом тестирования.",
    ruleDuration: "Лимит времени:",
    ruleDurationDesc: "По истечении таймера экзамен завершится автоматически.",
    ruleFullscreen: "Полноэкранный режим:",
    ruleFullscreenDesc:
      "Экзамен проходит в полноэкранном режиме. Переключение вкладок фиксируется как нарушение.",
    ruleRandom: "Случайный порядок:",
    ruleRandomDesc: "Вопросы и варианты ответов перемешиваются при каждой попытке.",
    ruleResults: "Результат и разбор:",
    ruleResultsDesc:
      "После завершения вы увидите балл, статистику по темам и подробное объяснение каждого вопроса.",
    agreeCheckbox: "Я ознакомился с правилами и готов начать экзамен.",
    startExamNow: "Начать экзамен",
    startingExam: "Запуск...",
    backToSetup: "Назад",

    loadingSession: "Загрузка экзамена...",
    questionOf: "Вопрос",
    of: "из",
    answered: "Отвечено",
    unanswered: "Без ответа",
    flagged: "Отмечено",
    flagQuestion: "Отметить",
    flaggedQuestion: "Отмечен",
    previous: "Назад",
    next: "Далее",
    reviewAll: "Обзор вопросов",
    submitExam: "Завершить тест",
    saving: "Сохранение...",
    saved: "Сохранено",
    enterFullscreen: "Полный экран",
    exitFullscreen: "Обычный экран",
    multipleSelectHint: "Выберите несколько вариантов",
    singleSelectHint: "Выберите один правильный ответ",
    warningTitle: "Предупреждение",
    acknowledgeContinue: "Понятно, продолжить",
    terminatedTitle: "Экзамен завершён",
    viewResults: "Посмотреть результаты",
    questionNavigator: "Навигация по вопросам",
    close: "Закрыть",

    loadingSummary: "Загрузка сводки...",
    submitTitle: "Завершить экзамен?",
    submitDesc:
      "Проверьте ответы перед отправкой. После завершения изменить ответы будет нельзя.",
    returnToExam: "Вернуться к тесту",
    confirmSubmit: "Да, завершить",
    submitting: "Подсчёт...",

    calculatingResults: "Подсчёт результатов...",
    passedBadge: "СДАН УСПЕШНО",
    failedBadge: "НЕ СДАН",
    scoreLabel: "Балл",
    correctLabel: "Верно",
    incorrectLabel: "Неверно",
    timeSpentLabel: "Затрачено времени",
    violationsLabel: "Нарушения",
    topicPerformanceTitle: "Результаты по темам",
    viewAnalysis: "Подробный разбор вопросов",
    retakeExam: "Пройти заново",
    viewHistory: "История попыток",

    backToResults: "Назад к результатам",
    detailedAnalysisTitle: "Подробный разбор вопросов",
    tabAll: "Все",
    tabIncorrect: "Ошибки",
    tabCorrect: "Верные",
    tabUnanswered: "Пропущенные",
    yourAnswer: "Ваш ответ",
    correctAnswer: "Правильный ответ",
    noAnswerSelected: "Ответ не выбран",
    explanationLabel: "Объяснение",
    noQuestionsInFilter: "В этой категории нет вопросов.",

    loadingDashboard: "Загрузка статистики...",
    welcomeBack: "Добро пожаловать",
    dashboardSubtitle: "Ваша статистика подготовки к PCEP и PCAP.",
    totalCompleted: "Всего пройдено",
    bestScore: "Лучший балл",
    averageScore: "Средний балл",
    passRate: "Процент сдачи",
    recentActivity: "Последние попытки",
    noExamsYet: "Вы ещё не прошли ни одного теста.",
    takeFirstExam: "Пройти первый тест",
    historyTitle: "История экзаменов",
    historySubtitle: "Полный список всех ваших попыток PCEP и PCAP.",
    filterAll: "Все",
    dateCol: "Дата",
    examCol: "Экзамен",
    scoreCol: "Балл",
    statusCol: "Статус",
    timeCol: "Время",
    actionCol: "Действие",
    viewResultBtn: "Результат",
    passedStatus: "Сдан",
    failedStatus: "Не сдан",
  },
  en: {
    navSubtitle: "PCEP & PCAP Simulator",
    navPcep: "PCEP",
    navPcap: "PCAP",
    navDashboard: "Dashboard",
    navHistory: "History",

    heroBadge: "Official-Grade Certification Simulator",
    heroTitle: "PYTHON CERTIFICATION MOCK EXAM",
    heroSubtitle: "Prepare for your Python certification with realistic exam simulations.",
    pcepBadge: "Entry Level",
    pcepTitle: "PCEP™ – Certified Entry-Level Python Programmer",
    pcepDesc:
      "Computer programming fundamentals, Python basics, data types, control flow, collections, functions, and exceptions.",
    pcapBadge: "Associate Level",
    pcapTitle: "PCAP™ – Certified Associate Python Programmer",
    pcapDesc:
      "Modules and packages, exceptions, strings, object-oriented programming (OOP), list comprehensions, and generators.",
    questionsLabel: "Questions",
    durationLabel: "Duration",
    passMarkLabel: "Pass Mark",
    poolLabel: "Pool",
    activeSuffix: "active",
    minSuffix: "min",
    startMockExam: "Start Mock Exam",
    completedLabel: "Completed:",
    bestScoreLabel: "Best Score:",
    passRateLabel: "Pass Rate:",
    openDashboard: "Open Dashboard",
    examHistory: "Exam History",
    bottomBannerText:
      "Cryptographically randomized questions, server-validated timer, and full post-exam analysis.",

    loadingConfig: "Loading exam configuration...",
    certExamSetup: "Certification Exam Setup",
    pcepFull: "PCEP — Certified Entry-Level Python Programmer",
    pcapFull: "PCAP — Certified Associate Python Programmer",
    activeSessionDetected: "Active Exam Session Detected:",
    activeSessionDesc: "You have an in-progress session that has not been submitted yet.",
    resumeSession: "Resume Session",
    examQuestions: "Exam Questions",
    duration: "Duration",
    passingScore: "Passing Score",
    questionPool: "Question Pool",
    topicFilterTitle: "Topic Pool Breakdown (Optional Focus Filter)",
    topicFilterDesc:
      "Leave unselected to draw randomly across all topics, or select specific topics to focus on.",
    backToHome: "Back to Home",
    continueToInstructions: "Continue to Exam Instructions",

    loadingInstructions: "Loading instructions...",
    instructionsTitle: "Exam Rules & Instructions",
    instructionsSubtitle: "Please review the simulation conditions before starting.",
    ruleDuration: "Time Limit:",
    ruleDurationDesc: "The exam will automatically submit when the timer reaches zero.",
    ruleFullscreen: "Fullscreen & Monitoring:",
    ruleFullscreenDesc:
      "The exam runs in fullscreen mode. Switching tabs or exiting fullscreen is logged as a violation.",
    ruleRandom: "Randomized Delivery:",
    ruleRandomDesc: "Questions and answer options are shuffled on every attempt.",
    ruleResults: "Results & Analysis:",
    ruleResultsDesc:
      "Upon completion, view your score, topic breakdown, and detailed explanations for every question.",
    agreeCheckbox: "I have read and agree to the exam rules and am ready to begin.",
    startExamNow: "Start Exam",
    startingExam: "Starting...",
    backToSetup: "Back",

    loadingSession: "Loading exam session...",
    questionOf: "Question",
    of: "of",
    answered: "Answered",
    unanswered: "Unanswered",
    flagged: "Flagged",
    flagQuestion: "Flag",
    flaggedQuestion: "Flagged",
    previous: "Previous",
    next: "Next",
    reviewAll: "Review All",
    submitExam: "Submit Exam",
    saving: "Saving...",
    saved: "Saved",
    enterFullscreen: "Fullscreen",
    exitFullscreen: "Exit Fullscreen",
    multipleSelectHint: "Select all that apply",
    singleSelectHint: "Select one answer",
    warningTitle: "Environment Warning",
    acknowledgeContinue: "Acknowledge & Continue",
    terminatedTitle: "Exam Terminated",
    viewResults: "View Results",
    questionNavigator: "Question Navigator",
    close: "Close",

    loadingSummary: "Loading submission summary...",
    submitTitle: "Submit Mock Exam?",
    submitDesc:
      "Review your completion status before finalizing. Once submitted, you cannot change your answers.",
    returnToExam: "Return to Exam",
    confirmSubmit: "Confirm & Submit",
    submitting: "Submitting...",

    calculatingResults: "Calculating exam results...",
    passedBadge: "PASSED",
    failedBadge: "FAILED",
    scoreLabel: "Score",
    correctLabel: "Correct",
    incorrectLabel: "Incorrect",
    timeSpentLabel: "Time Spent",
    violationsLabel: "Violations",
    topicPerformanceTitle: "Topic Performance Breakdown",
    viewAnalysis: "View Detailed Question Analysis",
    retakeExam: "Retake Exam",
    viewHistory: "Exam History",

    backToResults: "Back to Results Summary",
    detailedAnalysisTitle: "Detailed Question Analysis",
    tabAll: "All",
    tabIncorrect: "Incorrect",
    tabCorrect: "Correct",
    tabUnanswered: "Unanswered",
    yourAnswer: "Your Answer",
    correctAnswer: "Correct Answer",
    noAnswerSelected: "No answer selected",
    explanationLabel: "Explanation",
    noQuestionsInFilter: "No questions match this filter.",

    loadingDashboard: "Loading your dashboard...",
    welcomeBack: "Welcome",
    dashboardSubtitle: "Your PCEP and PCAP certification readiness overview.",
    totalCompleted: "Total Completed",
    bestScore: "Best Score",
    averageScore: "Average Score",
    passRate: "Pass Rate",
    recentActivity: "Recent Activity",
    noExamsYet: "No completed exams yet.",
    takeFirstExam: "Take Your First Exam",
    historyTitle: "Exam History",
    historySubtitle: "Complete log of all your PCEP & PCAP simulation attempts.",
    filterAll: "All",
    dateCol: "Date",
    examCol: "Exam",
    scoreCol: "Score",
    statusCol: "Status",
    timeCol: "Time",
    actionCol: "Action",
    viewResultBtn: "Results",
    passedStatus: "Passed",
    failedStatus: "Failed",
  },
} as const;

export type TranslationKeys = keyof typeof translations.en;

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof translations)["en"];
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "uz",
  setLang: () => {},
  t: translations.uz as unknown as (typeof translations)["en"],
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("uz");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (saved === "uz" || saved === "ru" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang] as unknown as (typeof translations)["en"],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
