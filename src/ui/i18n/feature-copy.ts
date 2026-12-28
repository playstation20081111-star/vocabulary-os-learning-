import type {
  AgeGroup,
  GenderOption,
  LearningGoal,
  StudyFocus,
  StudyPlan,
  UiLanguage,
} from '../../contracts/models';

export interface FeatureCopy {
  navExams: string;
  navProfile: string;
  onboarding: {
    title: string;
    skip: string;
    back: string;
    next: string;
    finish: string;
    startPlan: string;
    stepLabel: string;
    levelTitle: string;
    levelSub: string;
    takeQuickTest: string;
    quickTestTitle: string;
    quickTestSub: string;
    goalsTitle: string;
    goalsSub: string;
    aboutTitle: string;
    aboutSub: string;
    ageLabel: string;
    genderLabel: string;
    timeTitle: string;
    timeSub: string;
    focusLabel: string;
    targetLabel: string;
    resultTitle: string;
    resultSub: string;
    weeksEst: string;
    wordsDay: string;
    breakdownTitle: string;
    bdVocab: string;
    bdGrammar: string;
    bdPractice: string;
    bdExam: string;
    tracks: Record<StudyPlan['trackKey'], string>;
    goals: Record<LearningGoal, string>;
    ages: Record<AgeGroup, string>;
    genders: Record<GenderOption, string>;
    focuses: Record<StudyFocus, string>;
  };
  profile: {
    title: string;
    editProfile: string;
    saveProfile: string;
    cancel: string;
    changePhoto: string;
    removePhoto: string;
    nameLabel: string;
    bioLabel: string;
    bioPlaceholder: string;
    planTitle: string;
    retakeSurvey: string;
    noPlanTitle: string;
    noPlanSub: string;
    statsTitle: string;
    totalWords: string;
    mastered: string;
    learning: string;
    review: string;
    reviewsTotal: string;
    minutesTotal: string;
    accuracy: string;
    unitsDone: string;
    examsDone: string;
    streak: string;
    cefrChartTitle: string;
    weekChartTitle: string;
    openSettings: string;
    signOut: string;
    guestSignIn: string;
    guestBadge: string;
  };
  study: {
    title: string;
    dailyReviewTitle: string;
    dailyReviewSub: string;
    startReview: string;
    recommendedTag: string;
    completedTag: string;
    startUnit: string;
    repeatUnit: string;
    allLevels: string;
    grammarTitle: string;
    continueToPractice: string;
    flipHint: string;
    tapToFlip: string;
    rateAgain: string;
    rateHard: string;
    rateGood: string;
    rateEasy: string;
    quizTitle: string;
    listenTitle: string;
    typeTitle: string;
    typePlaceholder: string;
    check: string;
    nextItem: string;
    doneTitle: string;
    doneSub: string;
    doneBtn: string;
    correctAnswer: string;
  };
  exams: {
    title: string;
    all: string;
    nmt: string;
    zno: string;
    international: string;
    modeLabel: string;
    modePractice: string;
    modeExam: string;
    startBtn: string;
    bestLabel: string;
    officialCount: string;
    archiveLink: string;
    sourceNote: string;
    readingPart: string;
    usePart: string;
    vocabPart: string;
    grammarPart: string;
    questionOf: string;
    flagBtn: string;
    finishBtn: string;
    prevBtn: string;
    nextBtn: string;
    explanationTitle: string;
    rightBadge: string;
    wrongBadge: string;
    resultsTitle: string;
    scaledLabel: string;
    rawLabel: string;
    reviewAnswers: string;
    retryBtn: string;
    backToHub: string;
    historyTitle: string;
    noAttempts: string;
    timeLeft: string;
  };
}

export const FEATURE_COPY: Record<UiLanguage, FeatureCopy> = {
  ru: {
    navExams: 'Экзамены',
    navProfile: 'Профиль',
    onboarding: {
      title: 'Личный план',
      skip: 'Пропустить',
      back: 'Назад',
      next: 'Далее',
      finish: 'Создать план',
      startPlan: 'Начать обучение',
      stepLabel: 'Шаг',
      levelTitle: 'Какой у вас сейчас уровень?',
      levelSub: 'Подберём уроки и словарь точно под ваш старт.',
      takeQuickTest: 'Не знаю — пройти тест из 5 вопросов',
      quickTestTitle: 'Экспресс-оценка уровня',
      quickTestSub: 'Ответьте на 5 коротких вопросов',
      goalsTitle: 'Какие у вас цели?',
      goalsSub: 'Можно выбрать несколько вариантов.',
      aboutTitle: 'Немного о вас',
      aboutSub: 'Нужно, чтобы точнее рассчитать темп и темы.',
      ageLabel: 'Возраст',
      genderLabel: 'Пол (по желанию)',
      timeTitle: 'Сколько минут в день готовы уделять?',
      timeSub: 'Лучше стабильно понемногу, чем редко и долго.',
      focusLabel: 'На чём сделать упор?',
      targetLabel: 'Желаемый уровень',
      resultTitle: 'Ваша программа готова',
      resultSub: 'Мы адаптировали уроки, цель на день и подборку слов.',
      weeksEst: 'нед. ориентировочно',
      wordsDay: 'слов / день',
      breakdownTitle: 'Ежедневный ритм',
      bdVocab: 'Словарь',
      bdGrammar: 'Грамматика',
      bdPractice: 'Практика',
      bdExam: 'Экзамены',
      tracks: {
        exam_prep: 'Подготовка к экзаменам (НМТ / ЗНО / IELTS)',
        career_it: 'Карьера, IT и рабочее общение',
        travel_daily: 'Разговорный, поездки и переезд',
        academic: 'Учёба, книги и медиа',
        balanced: 'Сбалансированный курс A0 → C2',
      },
      goals: {
        exams: 'НМТ / ЗНО / IELTS',
        career: 'Работа и карьера',
        travel: 'Путешествия',
        relocation: 'Переезд',
        daily: 'Повседневная речь',
        it: 'IT и технологии',
        media: 'Фильмы и книги',
        study: 'Учёба',
      },
      ages: {
        u14: 'До 14',
        '14_17': '14–17',
        '18_24': '18–24',
        '25_34': '25–34',
        '35_49': '35–49',
        '50p': '50+',
      },
      genders: {
        female: 'Женский',
        male: 'Мужской',
        other: 'Другой',
        prefer_not_say: 'Не указывать',
      },
      focuses: {
        speaking: 'Разговорная речь',
        vocabulary: 'Словарный запас',
        grammar: 'Грамматика',
        reading: 'Чтение',
        listening: 'Аудирование',
        exams: 'Формат тестов',
      },
    },
    profile: {
      title: 'Профиль',
      editProfile: 'Редактировать профиль',
      saveProfile: 'Сохранить',
      cancel: 'Отмена',
      changePhoto: 'Изменить фото',
      removePhoto: 'Удалить',
      nameLabel: 'Имя профиля',
      bioLabel: 'О себе / цель',
      bioPlaceholder: 'Например: готовлюсь к НМТ на 190+',
      planTitle: 'Личная программа',
      retakeSurvey: 'Пройти опрос заново',
      noPlanTitle: 'Создайте личный план',
      noPlanSub: 'Мини-опрос подберёт уроки, темп и цель под вас.',
      statsTitle: 'Статистика обучения',
      totalWords: 'Слов в словаре',
      mastered: 'Выучено',
      learning: 'Изучаю',
      review: 'Повтор',
      reviewsTotal: 'Повторений',
      minutesTotal: 'Минут учёбы',
      accuracy: 'Точность',
      unitsDone: 'Уроков пройдено',
      examsDone: 'Тестов сдано',
      streak: 'Дней подряд',
      cefrChartTitle: 'Словарь по уровням CEFR',
      weekChartTitle: 'Активность за 7 дней',
      openSettings: 'Настройки (язык, тема, цели)',
      signOut: 'Выйти из аккаунта',
      guestSignIn: 'Войти или создать аккаунт',
      guestBadge: 'Гость',
    },
    study: {
      title: 'Практика · A0 → C2',
      dailyReviewTitle: 'Повторение на сегодня',
      dailyReviewSub: 'Интервальные карточки из вашего словаря',
      startReview: 'Начать повтор',
      recommendedTag: 'Рекомендуем',
      completedTag: 'Пройдено',
      startUnit: 'Пройти урок',
      repeatUnit: 'Повторить',
      allLevels: 'Все',
      grammarTitle: 'Грамматика урока',
      continueToPractice: 'Перейти к практике',
      flipHint: 'Нажмите, чтобы перевернуть карточку',
      tapToFlip: 'Показать перевод',
      rateAgain: 'Снова',
      rateHard: 'Трудно',
      rateGood: 'Хорошо',
      rateEasy: 'Легко',
      quizTitle: 'Выберите перевод',
      listenTitle: 'Что вы услышали?',
      typeTitle: 'Напишите слово по-английски',
      typePlaceholder: 'Введите ответ...',
      check: 'Проверить',
      nextItem: 'Далее',
      doneTitle: 'Урок завершён!',
      doneSub: 'Результат сохранён в вашей статистике и профиле.',
      doneBtn: 'Готово',
      correctAnswer: 'Правильный ответ',
    },
    exams: {
      title: 'Экзамены',
      all: 'Все',
      nmt: 'НМТ',
      zno: 'ЗНО',
      international: 'Международные',
      modeLabel: 'Режим',
      modePractice: 'Тренировка',
      modeExam: 'Экзамен',
      startBtn: 'Начать тест',
      bestLabel: 'Лучший',
      officialCount: 'офиц. заданий',
      archiveLink: 'Полный архив на zno.osvita.ua',
      sourceNote:
        'Тренировочные варианты составлены в формате реальных экзаменов НМТ, ЗНО, IELTS, TOEFL и Cambridge. Полный официальный архив прошлых лет доступен на zno.osvita.ua.',
      readingPart: 'Reading',
      usePart: 'Use of English',
      vocabPart: 'Vocabulary',
      grammarPart: 'Grammar',
      questionOf: 'Вопрос',
      flagBtn: 'Отметить',
      finishBtn: 'Завершить',
      prevBtn: 'Назад',
      nextBtn: 'Далее',
      explanationTitle: 'Разбор ответа',
      rightBadge: 'Верно',
      wrongBadge: 'Ошибка',
      resultsTitle: 'Результат теста',
      scaledLabel: 'Оценка по шкале',
      rawLabel: 'Правильных ответов',
      reviewAnswers: 'Разбор вопросов',
      retryBtn: 'Пройти ещё раз',
      backToHub: 'К списку экзаменов',
      historyTitle: 'История попыток',
      noAttempts: 'Пока нет пройденных тестов.',
      timeLeft: 'Осталось',
    },
  },
  uk: {
    navExams: 'Іспити',
    navProfile: 'Профіль',
    onboarding: {
      title: 'Особистий план',
      skip: 'Пропустити',
      back: 'Назад',
      next: 'Далі',
      finish: 'Створити план',
      startPlan: 'Почати навчання',
      stepLabel: 'Крок',
      levelTitle: 'Який у вас зараз рівень?',
      levelSub: 'Доберемо уроки та словник точно під ваш старт.',
      takeQuickTest: 'Не знаю — пройти тест із 5 питань',
      quickTestTitle: 'Експрес-оцінка рівня',
      quickTestSub: 'Дайте відповідь на 5 коротких питань',
      goalsTitle: 'Які у вас цілі?',
      goalsSub: 'Можна обрати кілька варіантів.',
      aboutTitle: 'Трохи про вас',
      aboutSub: 'Щоб точніше розрахувати темп і теми.',
      ageLabel: 'Вік',
      genderLabel: 'Стать (за бажанням)',
      timeTitle: 'Скільки хвилин на день готові приділяти?',
      timeSub: 'Краще стабільно потроху, ніж рідко і довго.',
      focusLabel: 'На чому зробити акцент?',
      targetLabel: 'Бажаний рівень',
      resultTitle: 'Ваша програма готова',
      resultSub: 'Ми адаптували уроки, ціль на день і добірку слів.',
      weeksEst: 'тиж. орієнтовно',
      wordsDay: 'слів / день',
      breakdownTitle: 'Щоденний ритм',
      bdVocab: 'Словник',
      bdGrammar: 'Граматика',
      bdPractice: 'Практика',
      bdExam: 'Іспити',
      tracks: {
        exam_prep: 'Підготовка до іспитів (НМТ / ЗНО / IELTS)',
        career_it: 'Кар’єра, IT і робоче спілкування',
        travel_daily: 'Розмовна, подорожі й переїзд',
        academic: 'Навчання, книжки та медіа',
        balanced: 'Збалансований курс A0 → C2',
      },
      goals: {
        exams: 'НМТ / ЗНО / IELTS',
        career: 'Робота та кар’єра',
        travel: 'Подорожі',
        relocation: 'Переїзд',
        daily: 'Щоденне мовлення',
        it: 'IT і технології',
        media: 'Фільми та книжки',
        study: 'Навчання',
      },
      ages: {
        u14: 'До 14',
        '14_17': '14–17',
        '18_24': '18–24',
        '25_34': '25–34',
        '35_49': '35–49',
        '50p': '50+',
      },
      genders: {
        female: 'Жіноча',
        male: 'Чоловіча',
        other: 'Інша',
        prefer_not_say: 'Не вказувати',
      },
      focuses: {
        speaking: 'Розмовне мовлення',
        vocabulary: 'Словниковий запас',
        grammar: 'Граматика',
        reading: 'Читання',
        listening: 'Аудіювання',
        exams: 'Формат тестів',
      },
    },
    profile: {
      title: 'Профіль',
      editProfile: 'Редагувати профіль',
      saveProfile: 'Зберегти',
      cancel: 'Скасувати',
      changePhoto: 'Змінити фото',
      removePhoto: 'Видалити',
      nameLabel: 'Ім’я профілю',
      bioLabel: 'Про себе / ціль',
      bioPlaceholder: 'Наприклад: готуюся до НМТ на 190+',
      planTitle: 'Особиста програма',
      retakeSurvey: 'Пройти опитування знову',
      noPlanTitle: 'Створіть особистий план',
      noPlanSub: 'Міні-опитування підбере уроки, темп і ціль під вас.',
      statsTitle: 'Статистика навчання',
      totalWords: 'Слів у словнику',
      mastered: 'Вивчено',
      learning: 'Вивчаю',
      review: 'Повтор',
      reviewsTotal: 'Повторень',
      minutesTotal: 'Хвилин навчання',
      accuracy: 'Точність',
      unitsDone: 'Уроків пройдено',
      examsDone: 'Тестів складено',
      streak: 'Днів поспіль',
      cefrChartTitle: 'Словник за рівнями CEFR',
      weekChartTitle: 'Активність за 7 днів',
      openSettings: 'Налаштування (мова, тема, цілі)',
      signOut: 'Вийти з акаунта',
      guestSignIn: 'Увійти або створити акаунт',
      guestBadge: 'Гість',
    },
    study: {
      title: 'Практика · A0 → C2',
      dailyReviewTitle: 'Повторення на сьогодні',
      dailyReviewSub: 'Інтервальні картки з вашого словника',
      startReview: 'Почати повтор',
      recommendedTag: 'Рекомендуємо',
      completedTag: 'Пройдено',
      startUnit: 'Пройти урок',
      repeatUnit: 'Повторити',
      allLevels: 'Усі',
      grammarTitle: 'Граматика уроку',
      continueToPractice: 'Перейти до практики',
      flipHint: 'Натисніть, щоб перевернути картку',
      tapToFlip: 'Показати переклад',
      rateAgain: 'Знову',
      rateHard: 'Важко',
      rateGood: 'Добре',
      rateEasy: 'Легко',
      quizTitle: 'Оберіть переклад',
      listenTitle: 'Що ви почули?',
      typeTitle: 'Напишіть слово англійською',
      typePlaceholder: 'Введіть відповідь...',
      check: 'Перевірити',
      nextItem: 'Далі',
      doneTitle: 'Урок завершено!',
      doneSub: 'Результат збережено у вашій статистиці та профілі.',
      doneBtn: 'Готово',
      correctAnswer: 'Правильна відповідь',
    },
    exams: {
      title: 'Іспити',
      all: 'Усі',
      nmt: 'НМТ',
      zno: 'ЗНО',
      international: 'Міжнародні',
      modeLabel: 'Режим',
      modePractice: 'Тренування',
      modeExam: 'Іспит',
      startBtn: 'Почати тест',
      bestLabel: 'Найкращий',
      officialCount: 'офіц. завдань',
      archiveLink: 'Повний архів на zno.osvita.ua',
      sourceNote:
        'Тренувальні варіанти складено у форматі реальних іспитів НМТ, ЗНО, IELTS, TOEFL та Cambridge. Повний офіційний архів минулих років доступний на zno.osvita.ua.',
      readingPart: 'Reading',
      usePart: 'Use of English',
      vocabPart: 'Vocabulary',
      grammarPart: 'Grammar',
      questionOf: 'Питання',
      flagBtn: 'Позначити',
      finishBtn: 'Завершити',
      prevBtn: 'Назад',
      nextBtn: 'Далі',
      explanationTitle: 'Розбір відповіді',
      rightBadge: 'Правильно',
      wrongBadge: 'Помилка',
      resultsTitle: 'Результат тесту',
      scaledLabel: 'Оцінка за шкалою',
      rawLabel: 'Правильних відповідей',
      reviewAnswers: 'Розбір питань',
      retryBtn: 'Пройти ще раз',
      backToHub: 'До списку іспитів',
      historyTitle: 'Історія спроб',
      noAttempts: 'Поки що немає пройдених тестів.',
      timeLeft: 'Залишилось',
    },
  },
  en: {
    navExams: 'Exams',
    navProfile: 'Profile',
    onboarding: {
      title: 'Personal Plan',
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      finish: 'Build Plan',
      startPlan: 'Start Learning',
      stepLabel: 'Step',
      levelTitle: 'What is your current level?',
      levelSub: 'We tailor lessons and vocabulary to your exact starting point.',
      takeQuickTest: 'Not sure — take a 5-question quick check',
      quickTestTitle: 'Quick Level Check',
      quickTestSub: 'Answer 5 short questions',
      goalsTitle: 'What are your goals?',
      goalsSub: 'Choose one or more goals.',
      aboutTitle: 'A bit about you',
      aboutSub: 'Helps us calibrate pacing and topic relevance.',
      ageLabel: 'Age group',
      genderLabel: 'Gender (optional)',
      timeTitle: 'How many minutes per day?',
      timeSub: 'Short daily consistency beats rare marathon sessions.',
      focusLabel: 'What should we prioritize?',
      targetLabel: 'Target level',
      resultTitle: 'Your plan is ready',
      resultSub: 'Lessons, daily goals, and word lists are now personalized.',
      weeksEst: 'est. weeks',
      wordsDay: 'words / day',
      breakdownTitle: 'Daily rhythm',
      bdVocab: 'Vocabulary',
      bdGrammar: 'Grammar',
      bdPractice: 'Practice',
      bdExam: 'Exams',
      tracks: {
        exam_prep: 'Exam prep (NMT / ZNO / IELTS)',
        career_it: 'Career, IT & professional communication',
        travel_daily: 'Conversation, travel & relocation',
        academic: 'Studies, books & media',
        balanced: 'Balanced A0 → C2 path',
      },
      goals: {
        exams: 'NMT / ZNO / IELTS',
        career: 'Career & work',
        travel: 'Travel',
        relocation: 'Relocation',
        daily: 'Everyday speaking',
        it: 'IT & tech',
        media: 'Movies & books',
        study: 'Academic study',
      },
      ages: {
        u14: 'Under 14',
        '14_17': '14–17',
        '18_24': '18–24',
        '25_34': '25–34',
        '35_49': '35–49',
        '50p': '50+',
      },
      genders: {
        female: 'Female',
        male: 'Male',
        other: 'Other',
        prefer_not_say: 'Prefer not to say',
      },
      focuses: {
        speaking: 'Speaking',
        vocabulary: 'Vocabulary',
        grammar: 'Grammar',
        reading: 'Reading',
        listening: 'Listening',
        exams: 'Exam strategy',
      },
    },
    profile: {
      title: 'Profile',
      editProfile: 'Edit profile',
      saveProfile: 'Save',
      cancel: 'Cancel',
      changePhoto: 'Change photo',
      removePhoto: 'Remove',
      nameLabel: 'Display name',
      bioLabel: 'Bio / goal note',
      bioPlaceholder: 'e.g. Preparing for NMT 190+',
      planTitle: 'Personal study plan',
      retakeSurvey: 'Retake survey',
      noPlanTitle: 'Build your personal plan',
      noPlanSub: 'A quick survey tunes your lessons, pace, and word goal.',
      statsTitle: 'Learning statistics',
      totalWords: 'Total words',
      mastered: 'Mastered',
      learning: 'Learning',
      review: 'Review',
      reviewsTotal: 'Reviews',
      minutesTotal: 'Minutes',
      accuracy: 'Accuracy',
      unitsDone: 'Lessons done',
      examsDone: 'Exams taken',
      streak: 'Day streak',
      cefrChartTitle: 'Vocabulary by CEFR level',
      weekChartTitle: '7-day activity',
      openSettings: 'Settings (language, theme, goals)',
      signOut: 'Sign out',
      guestSignIn: 'Sign in or create account',
      guestBadge: 'Guest',
    },
    study: {
      title: 'Practice · A0 → C2',
      dailyReviewTitle: 'Today’s review',
      dailyReviewSub: 'Spaced-repetition cards from your library',
      startReview: 'Start review',
      recommendedTag: 'Recommended',
      completedTag: 'Completed',
      startUnit: 'Start lesson',
      repeatUnit: 'Practice again',
      allLevels: 'All',
      grammarTitle: 'Grammar focus',
      continueToPractice: 'Continue to practice',
      flipHint: 'Tap to flip the card',
      tapToFlip: 'Reveal translation',
      rateAgain: 'Again',
      rateHard: 'Hard',
      rateGood: 'Good',
      rateEasy: 'Easy',
      quizTitle: 'Choose the translation',
      listenTitle: 'What did you hear?',
      typeTitle: 'Type the English word',
      typePlaceholder: 'Type your answer...',
      check: 'Check',
      nextItem: 'Next',
      doneTitle: 'Lesson complete!',
      doneSub: 'Your progress has been saved to your profile and stats.',
      doneBtn: 'Done',
      correctAnswer: 'Correct answer',
    },
    exams: {
      title: 'Exams',
      all: 'All',
      nmt: 'NMT',
      zno: 'ZNO',
      international: 'International',
      modeLabel: 'Mode',
      modePractice: 'Practice',
      modeExam: 'Timed Exam',
      startBtn: 'Start test',
      bestLabel: 'Best',
      officialCount: 'official tasks',
      archiveLink: 'Full archive on zno.osvita.ua',
      sourceNote:
        'Practice tests follow the real formats of NMT, ZNO, IELTS, TOEFL, and Cambridge exams. Full official past-year booklets are available at zno.osvita.ua.',
      readingPart: 'Reading',
      usePart: 'Use of English',
      vocabPart: 'Vocabulary',
      grammarPart: 'Grammar',
      questionOf: 'Question',
      flagBtn: 'Flag',
      finishBtn: 'Submit',
      prevBtn: 'Back',
      nextBtn: 'Next',
      explanationTitle: 'Explanation',
      rightBadge: 'Correct',
      wrongBadge: 'Incorrect',
      resultsTitle: 'Test result',
      scaledLabel: 'Scaled score',
      rawLabel: 'Correct answers',
      reviewAnswers: 'Review answers',
      retryBtn: 'Try again',
      backToHub: 'All exams',
      historyTitle: 'Attempt history',
      noAttempts: 'No completed tests yet.',
      timeLeft: 'Time left',
    },
  },
};
