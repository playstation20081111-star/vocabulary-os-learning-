import type { UnitPedagogyPack } from '../contracts/models.ts';

export const PEDAGOGY_A0_B1: Record<string, UnitPedagogyPack> = {
  /* ===================== A0 ===================== */
  'a0-1': {
    contrasts: [
      { wrong: 'I student.', right: 'I am a student.', note: { ru: 'Нужны глагол am и артикль a.', uk: 'Потрібні дієслово am та артикль a.', en: 'Keep both the verb am and the article a.' } },
      { wrong: 'She are ready.', right: 'She is ready.', note: { ru: 'С he/she/it всегда используется is.', uk: 'З he/she/it завжди вживається is.', en: 'Use is with he, she, and it.' } },
    ],
    grammarChecks: [
      {
        id: 'a0-1-g1',
        prompt: { ru: 'Выберите правильное предложение:', uk: 'Оберіть правильне речення:', en: 'Choose the correct sentence:' },
        options: ['We is friends.', 'We are friends.', 'We am friends.', 'We friends.'],
        correctIndex: 1,
        explanation: { ru: 'С местоимением we всегда ставится are.', uk: 'Із займенником we завжди ставиться are.', en: 'Always pair we with are.' },
      },
      {
        id: 'a0-1-g2',
        prompt: { ru: 'Как правильно сказать «Он мой друг»?', uk: 'Як правильно сказати «Він мій друг»?', en: 'Complete: "___ my friend."' },
        options: ['He am', 'He are', 'He is', 'He be'],
        correctIndex: 2,
        explanation: { ru: 'Для he/she/it форма глагола to be — is.', uk: 'Для he/she/it форма дієслова to be — is.', en: 'He takes is in the present simple.' },
      },
    ],
    clozeItems: [
      {
        id: 'a0-1-c1',
        before: 'Hello! I',
        after: 'ready to learn today.',
        answer: 'am',
        options: ['am', 'is', 'are', 'be'],
        translation: { ru: 'Привет! Я готов учиться сегодня.', uk: 'Привіт! Я готовий вчитися сьогодні.', en: 'Greeting and readiness.' },
        explanation: { ru: 'С местоимением I всегда используется am.', uk: 'Із займенником I завжди вживається am.', en: 'I always pairs with am.' },
      },
    ],
    reading: {
      title: { ru: 'Знакомство в классе', uk: 'Знайомство у класі', en: 'First Day in Class' },
      passageEn: 'Hello! My name is Marta. I am from Lviv. This is my friend Leo. We are together in English class today. Excuse me, where is the exit?',
      question: {
        id: 'a0-1-r1',
        prompt: { ru: 'Откуда Марта?', uk: 'Звідки Марта?', en: 'Where is Marta from?' },
        options: ['London', 'Lviv', 'Prague', 'Berlin'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «I am from Lviv.»', uk: 'У тексті: «I am from Lviv.»', en: 'Marta says "I am from Lviv."' },
      },
    },
    buildSentence: 'We are together today.',
    speakingTarget: 'Hello, I am ready to study together.',
    writingAnswer: 'together',
  },
  'a0-2': {
    contrasts: [
      { wrong: 'You understand this?', right: 'Do you understand this?', note: { ru: 'Для вопроса нужен помощник Do в начале.', uk: 'Для питання потрібен помічник Do на початку.', en: 'Start present questions with Do.' } },
      { wrong: 'How much it is?', right: 'How much is it?', note: { ru: 'is ставится перед it.', uk: 'is ставиться перед it.', en: 'Put is before it in questions.' } },
    ],
    grammarChecks: [
      {
        id: 'a0-2-g1',
        prompt: { ru: 'Выберите правильный вопрос о цене:', uk: 'Оберіть правильне питання про ціну:', en: 'Pick the correct price question:' },
        options: ['How much this is?', 'How much is this?', 'Is how much this?', 'Does how much this?'],
        correctIndex: 1,
        explanation: { ru: 'Глагол is идёт перед подлежащим this.', uk: 'Дієслово is стоїть перед підметом this.', en: 'Keep is before the subject this.' },
      },
    ],
    clozeItems: [
      {
        id: 'a0-2-c1',
        before: '',
        after: 'you have a quick question?',
        answer: 'Do',
        options: ['Do', 'Are', 'Is', 'Be'],
        translation: { ru: 'У тебя есть короткий вопрос?', uk: 'У тебе є коротке питання?', en: 'Asking if someone has a question.' },
        explanation: { ru: 'С глаголом have в настоящем вопросе нужен Do.', uk: 'З дієсловом have у питанні потрібен Do.', en: 'Use Do before you + base verb.' },
      },
    ],
    reading: {
      title: { ru: 'Короткий диалог', uk: 'Короткий діалог', en: 'At the Desk' },
      passageEn: 'Excuse me, how much is this book? It is ten euros. Do you understand the rule? Yes, thank you for your clear answer.',
      question: {
        id: 'a0-2-r1',
        prompt: { ru: 'Сколько стоит книга?', uk: 'Скільки коштує книга?', en: 'How much is the book?' },
        options: ['Five euros', 'Ten euros', 'Twelve euros', 'Twenty euros'],
        correctIndex: 1,
        explanation: { ru: 'Ответ: «It is ten euros.»', uk: 'Відповідь: «It is ten euros.»', en: 'The clerk says "It is ten euros."' },
      },
    },
    buildSentence: 'Do you understand this question?',
    speakingTarget: 'Excuse me, how much is this?',
    writingAnswer: 'question',
  },
  'a0-3': {
    contrasts: [
      { wrong: 'She drink water.', right: 'She drinks water.', note: { ru: 'Для he/she/it добавляем -s.', uk: 'Для he/she/it додаємо -s.', en: 'Add -s for he/she/it.' } },
      { wrong: 'He need time.', right: 'He needs time.', note: { ru: 'Окончание -s обязательно в Present Simple.', uk: 'Закінчення -s обов’язкове.', en: 'Keep the third-person -s.' } },
    ],
    grammarChecks: [
      {
        id: 'a0-3-g1',
        prompt: { ru: 'Закончите фразу: "My brother ___ early."', uk: 'Завершіть фразу: "My brother ___ early."', en: 'Complete: "My brother ___ early."' },
        options: ['wake up', 'wakes up', 'waking up', 'is wake up'],
        correctIndex: 1,
        explanation: { ru: 'My brother = he → нужно окончание -s (wakes up).', uk: 'My brother = he → потрібне закінчення -s.', en: 'Singular third-person takes -s.' },
      },
    ],
    clozeItems: [
      {
        id: 'a0-3-c1',
        before: 'Every morning my family',
        after: 'fresh water and tea.',
        answer: 'drinks',
        options: ['drinks', 'drinking', 'drinked', 'are drink'],
        translation: { ru: 'Каждое утро моя семья пьёт воду и чай.', uk: 'Щоранку моя родина п’є воду та чай.', en: 'Morning routine.' },
        explanation: { ru: 'My family здесь рассматривается как одно целое (it) → drinks.', uk: 'My family тут в однині → drinks.', en: 'Singular family takes drinks.' },
      },
    ],
    reading: {
      title: { ru: 'Утро дома', uk: 'Ранок удома', en: 'A Calm Morning' },
      passageEn: 'My morning starts at seven. My family sits near the window. I drink warm water and my sister reads a book. We need calm mornings before work.',
      question: {
        id: 'a0-3-r1',
        prompt: { ru: 'Во сколько начинается утро автора?', uk: 'О котрій годині починається ранок автора?', en: 'When does the morning start?' },
        options: ['At six', 'At seven', 'At eight', 'At nine'],
        correctIndex: 1,
        explanation: { ru: 'В первом предложении: «starts at seven».', uk: 'У першому реченні: «starts at seven».', en: 'It starts at seven.' },
      },
    },
    buildSentence: 'I drink water every morning.',
    speakingTarget: 'My family wakes up early in the morning.',
    writingAnswer: 'morning',
  },
  'a0-4': {
    contrasts: [
      { wrong: 'I want coffee.', right: 'I would like coffee, please.', note: { ru: 'I would like звучит намного вежливее.', uk: 'I would like звучить набагато ввічливіше.', en: 'I would like is softer and more polite.' } },
    ],
    grammarChecks: [
      {
        id: 'a0-4-g1',
        prompt: { ru: 'Какая просьба звучит наиболее вежливо?', uk: 'Яке прохання звучить найввічливіше?', en: 'Which request sounds most polite?' },
        options: ['Give me water.', 'I want water.', 'I would like some water, please.', 'Water now.'],
        correctIndex: 2,
        explanation: { ru: 'Конструкция I would like ... please — стандарт вежливости.', uk: 'Конструкція I would like ... please — стандарт ввічливості.', en: 'I would like ... please is polite and natural.' },
      },
    ],
    clozeItems: [
      {
        id: 'a0-4-c1',
        before: 'I would',
        after: 'to sit near the window, please.',
        answer: 'like',
        options: ['like', 'likes', 'liking', 'want'],
        translation: { ru: 'Я бы хотел сесть у окна, пожалуйста.', uk: 'Я хотів би сісти біля вікна, будь ласка.', en: 'Polite seating request.' },
        explanation: { ru: 'После would всегда идёт чистый глагол like.', uk: 'Після would завжди йде чисте дієслово like.', en: 'Follow would with the base verb like.' },
      },
    ],
    reading: {
      title: { ru: 'В пекарне', uk: 'У пекарні', en: 'At the Bakery' },
      passageEn: 'Good morning! Can I help you? Yes, please. I would like warm tea and a croissant. Of course! That is four euros. Thank you very much!',
      question: {
        id: 'a0-4-r1',
        prompt: { ru: 'Что заказал гость?', uk: 'Що замовив гість?', en: 'What did the customer order?' },
        options: ['Coffee and cake', 'Warm tea and a croissant', 'Juice and bread', 'Soup and water'],
        correctIndex: 1,
        explanation: { ru: 'Гость попросил «warm tea and a croissant».', uk: 'Гість попросив «warm tea and a croissant».', en: 'Warm tea and a croissant.' },
      },
    },
    buildSentence: 'I would like water please.',
    speakingTarget: 'Of course, thank you very much.',
    writingAnswer: 'of course',
  },

  /* ===================== A1 ===================== */
  'a1-1': {
    contrasts: [
      { wrong: 'He remembers always my name.', right: 'He always remembers my name.', note: { ru: 'Перед обычным глаголом.', uk: 'Перед звичайним дієсловом.', en: 'Before the main verb.' } },
      { wrong: 'She always is late.', right: 'She is always late.', note: { ru: 'После глагола to be (is).', uk: 'Після дієслова to be (is).', en: 'After am/is/are.' } },
    ],
    grammarChecks: [
      {
        id: 'a1-1-g1',
        prompt: { ru: 'Куда правильно поставить слово always?', uk: 'Куди правильно поставити слово always?', en: 'Choose the natural word order:' },
        options: ['They are always on time.', 'They always are on time.', 'Always they are on time.', 'They on time always are.'],
        correctIndex: 0,
        explanation: { ru: 'always идёт ПОСЛЕ are.', uk: 'always стоїть ПІСЛЯ are.', en: 'Put always after to be.' },
      },
      {
        id: 'a1-1-g2',
        prompt: { ru: 'Выберите правильный вариант:', uk: 'Оберіть правильний варіант:', en: 'Pick the correct sentence:' },
        options: ['I drink sometimes tea.', 'Sometimes I drink tea.', 'I drink tea sometimes never.', 'Drink I sometimes tea.'],
        correctIndex: 1,
        explanation: { ru: 'sometimes можно ставить в начало или перед глаголом drink.', uk: 'sometimes можна ставити на початок або перед drink.', en: 'Sometimes fits at the start or before the main verb.' },
      },
    ],
    clozeItems: [
      {
        id: 'a1-1-c1',
        before: 'I',
        after: 'remember to review three words before sleep.',
        answer: 'always',
        options: ['always', 'am', 'before', 'what'],
        translation: { ru: 'Я всегда помню повторить три слова перед сном.', uk: 'Я завжди пам’ятаю повторити три слова перед сном.', en: 'Daily study habit.' },
        explanation: { ru: 'always стоит перед смысловым глаголом remember.', uk: 'always стоїть перед дієсловом remember.', en: 'Frequency adverb precedes main verb.' },
      },
    ],
    reading: {
      title: { ru: 'План на день', uk: 'План на день', en: 'Simple Daily Rhythm' },
      passageEn: 'Oleg always wakes up at seven thirty. Sometimes he runs in the park, and sometimes he reads quietly at home. He is usually ready for work by nine.',
      question: {
        id: 'a1-1-r1',
        prompt: { ru: 'Во сколько Олег обычно готов к работе?', uk: 'О котрій годині Олег зазвичай готовий до роботи?', en: 'When is Oleg usually ready for work?' },
        options: ['At seven', 'By eight', 'By nine', 'By ten'],
        correctIndex: 2,
        explanation: { ru: 'В тексте: «usually ready for work by nine».', uk: 'У тексті: «usually ready for work by nine».', en: 'He is ready by nine.' },
      },
    },
    buildSentence: 'He always remembers my name.',
    speakingTarget: 'I always study for ten minutes every morning.',
    writingAnswer: 'remember',
  },
  'a1-2': {
    contrasts: [
      { wrong: 'I study English so it is important.', right: 'I study English because it is important.', note: { ru: 'because = причина, so = результат.', uk: 'because = причина, so = результат.', en: 'because gives the reason; so gives the result.' } },
    ],
    grammarChecks: [
      {
        id: 'a1-2-g1',
        prompt: { ru: 'Заполните пропуск: "We stayed home ___ it rained."', uk: 'Заповніть пропуск: "We stayed home ___ it rained."', en: 'Complete: "We stayed home ___ it rained."' },
        options: ['so', 'because', 'or', 'but'],
        correctIndex: 1,
        explanation: { ru: 'Дождь — это причина, поэтому нужна связка because.', uk: 'Дощ — причина, тому потрібен сполучник because.', en: 'Rain is the reason, so use because.' },
      },
    ],
    clozeItems: [
      {
        id: 'a1-2-c1',
        before: 'Make sure you',
        after: 'the answer that sounds natural.',
        answer: 'choose',
        options: ['choose', 'because', 'rain', 'cold'],
        translation: { ru: 'Убедись, что выбираешь естественный ответ.', uk: 'Переконайся, що обираєш природну відповідь.', en: 'Choosing carefully.' },
        explanation: { ru: 'После you нужен глагол choose (выбирать).', uk: 'Після you потрібне дієслово choose.', en: 'Base verb choose fits the slot.' },
      },
    ],
    reading: {
      title: { ru: 'Почему я учу слова утром', uk: 'Чому я вчу слова вранці', en: 'Why Mornings Work' },
      passageEn: 'Anna chooses short morning lessons because her mind is fresh. She makes sure her phone is silent. That simple habit is important for her progress.',
      question: {
        id: 'a1-2-r1',
        prompt: { ru: 'Почему Анна выбирает утренние уроки?', uk: 'Чому Анна обирає ранкові уроки?', en: 'Why does Anna pick morning lessons?' },
        options: ['They are longer', 'Her mind is fresh', 'Her phone rings less', 'The room is dark'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «because her mind is fresh».', uk: 'У тексті: «because her mind is fresh».', en: 'Her mind is fresh in the morning.' },
      },
    },
    buildSentence: 'I study daily because it is important.',
    speakingTarget: 'I choose short lessons because they are clear.',
    writingAnswer: 'because',
  },
  'a1-3': {
    contrasts: [
      { wrong: 'There is two books.', right: 'There are two books.', note: { ru: 'Две книги — множественное число → are.', uk: 'Дві книги — множина → are.', en: 'Plural nouns require There are.' } },
    ],
    grammarChecks: [
      {
        id: 'a1-3-g1',
        prompt: { ru: 'Выберите правильную форму:', uk: 'Оберіть правильну форму:', en: 'Pick the correct form:' },
        options: ['There is three chairs here.', 'There are three chairs here.', 'There am three chairs here.', 'Here is three chairs.'],
        correctIndex: 1,
        explanation: { ru: 'Three chairs — множественное число, ставим are.', uk: 'Three chairs — множина, ставимо are.', en: 'Plural subjects take There are.' },
      },
    ],
    clozeItems: [
      {
        id: 'a1-3-c1',
        before: 'There',
        after: 'a quiet table near the window.',
        answer: 'is',
        options: ['is', 'are', 'am', 'be'],
        translation: { ru: 'У окна есть тихий столик.', uk: 'Біля вікна є тихий столик.', en: 'Singular table.' },
        explanation: { ru: 'A quiet table — единственное число → is.', uk: 'A quiet table — однина → is.', en: 'Use is for a singular noun.' },
      },
    ],
    reading: {
      title: { ru: 'Записка на столе', uk: 'Записка на столі', en: 'A Note on the Desk' },
      passageEn: 'Hi Mark! There is fresh bread in the kitchen and there are two green apples in the bowl. Please call me after your lunch break.',
      question: {
        id: 'a1-3-r1',
        prompt: { ru: 'Что лежит в миске?', uk: 'Що лежить у мисці?', en: 'What is in the bowl?' },
        options: ['Fresh bread', 'Two green apples', 'Two oranges', 'Cold water'],
        correctIndex: 1,
        explanation: { ru: 'В записке: «there are two green apples in the bowl».', uk: 'У записці: «there are two green apples in the bowl».', en: 'Two green apples.' },
      },
    },
    buildSentence: 'There are two chairs near the door.',
    speakingTarget: 'There is a quiet room upstairs.',
    writingAnswer: 'important',
  },
  'a1-4': {
    contrasts: [
      { wrong: 'Could you to help me?', right: 'Could you help me?', note: { ru: 'После could/can НЕ ставится to.', uk: 'Після could/can НЕ ставиться to.', en: 'Never put to after modal verbs.' } },
    ],
    grammarChecks: [
      {
        id: 'a1-4-g1',
        prompt: { ru: 'Выберите грамматически верную просьбу:', uk: 'Оберіть граматично правильне прохання:', en: 'Pick the correct request:' },
        options: ['Could you to repeat?', 'Could you repeating?', 'Could you repeat that, please?', 'Could you repeats that?'],
        correctIndex: 2,
        explanation: { ru: 'После Could идёт базовый глагол без to и без окончаний.', uk: 'Після Could йде базове дієслово без to.', en: 'Could + bare infinitive (repeat).' },
      },
    ],
    clozeItems: [
      {
        id: 'a1-4-c1',
        before: 'Could you',
        after: 'a little slower, please?',
        answer: 'speak',
        options: ['speak', 'to speak', 'speaks', 'speaking'],
        translation: { ru: 'Не могли бы вы говорить немного медленнее?', uk: 'Чи не могли б ви говорити трохи повільніше?', en: 'Asking someone to slow down.' },
        explanation: { ru: 'После Could ставим чистый глагол speak.', uk: 'Після Could ставимо чисте дієслово speak.', en: 'Modal verb takes base verb speak.' },
      },
    ],
    reading: {
      title: { ru: 'В книжном магазине', uk: 'У книгарні', en: 'Asking for Help' },
      passageEn: 'Excuse me, could you help me find an English workbook? Of course! They are near the left wall. Could I also pay by card? Yes, no problem.',
      question: {
        id: 'a1-4-r1',
        prompt: { ru: 'Где находятся рабочие тетради?', uk: 'Де знаходяться робочі зошити?', en: 'Where are the workbooks?' },
        options: ['By the door', 'Near the left wall', 'On the top shelf', 'Near the window'],
        correctIndex: 1,
        explanation: { ru: 'Продавец сказал: «near the left wall».', uk: 'Продавець сказав: «near the left wall».', en: 'Near the left wall.' },
      },
    },
    buildSentence: 'Could you speak slowly please?',
    speakingTarget: 'Could you help me find this street, please?',
    writingAnswer: 'could',
  },

  /* ===================== A2 ===================== */
  'a2-1': {
    contrasts: [
      { wrong: 'Did you checked the gate?', right: 'Did you check the gate?', note: { ru: 'После did возвращаем 1-ю форму глагола.', uk: 'Після did повертаємо 1-шу форму дієслова.', en: 'Reset to base verb after did.' } },
      { wrong: 'We goed to the airport.', right: 'We went to the airport.', note: { ru: 'go — неправильный глагол (went).', uk: 'go — неправильне дієслово (went).', en: 'go becomes went in the past.' } },
    ],
    grammarChecks: [
      {
        id: 'a2-1-g1',
        prompt: { ru: 'Выберите правильный вопрос о поездке:', uk: 'Оберіть правильне питання про поїздку:', en: 'Choose the right past question:' },
        options: ['Did they arrived early?', 'Did they arrive early?', 'Arrived they early?', 'Do they arrived early?'],
        correctIndex: 1,
        explanation: { ru: 'did уже показывает прошлое время — arrive остаётся в базовой форме.', uk: 'did уже показує минулий час — arrive лишається базовим.', en: 'Did carries the past tense.' },
      },
    ],
    clozeItems: [
      {
        id: 'a2-1-c1',
        before: 'We reached the',
        after: 'two hours before boarding.',
        answer: 'airport',
        options: ['airport', 'pillow', 'kitchen', 'garden'],
        translation: { ru: 'Мы приехали в аэропорт за два часа до посадки.', uk: 'Ми приїхали в аеропорт за дві години до посадки.', en: 'Travel timing.' },
        explanation: { ru: 'Контекст boarding указывает на airport.', uk: 'Контекст boarding вказує на airport.', en: 'Boarding happens at the airport.' },
      },
    ],
    errorFixes: [
      {
        id: 'a2-1-e1',
        brokenSentence: 'She didn’t checked the schedule yesterday.',
        options: [
          'She didn’t check the schedule yesterday.',
          'She doesn’t checked the schedule yesterday.',
          'She didn’t checking the schedule yesterday.',
        ],
        correctIndex: 0,
        explanation: { ru: 'После didn’t всегда идёт чистая форма глагола: check.', uk: 'Після didn’t завжди йде чиста форма: check.', en: 'Use base verb check after didn’t.' },
      },
    ],
    reading: {
      title: { ru: 'Поездка в Прагу', uk: 'Поїздка до Праги', en: 'An Early Flight' },
      passageEn: 'Last Friday we woke up early and checked the train schedule online. Our journey was smooth, and we reached the airport two hours before the flight. Luckily, our luggage was light.',
      question: {
        id: 'a2-1-r1',
        prompt: { ru: 'Как автор проверил расписание?', uk: 'Як автор перевірив розклад?', en: 'How did they check the schedule?' },
        options: ['By calling a friend', 'Online', 'At the gate', 'On paper'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «checked the train schedule online».', uk: 'У тексті: «checked the train schedule online».', en: 'They checked it online.' },
      },
    },
    buildSentence: 'Did you check the train schedule?',
    speakingTarget: 'We reached the airport two hours early.',
    writingAnswer: 'schedule',
  },
  'a2-2': {
    contrasts: [
      { wrong: 'You should to keep the receipt.', right: 'You should keep the receipt.', note: { ru: 'Без to после should.', uk: 'Без to після should.', en: 'No to after should.' } },
    ],
    grammarChecks: [
      {
        id: 'a2-2-g1',
        prompt: { ru: 'Выберите лучший совет покупателю:', uk: 'Оберіть найкращу пораду покупцю:', en: 'Pick the correct advice:' },
        options: ['You should to keep it.', 'You should keeping it.', 'You should keep the receipt.', 'You shoulds keep it.'],
        correctIndex: 2,
        explanation: { ru: 'should + глагол без to (keep).', uk: 'should + дієслово без to (keep).', en: 'Modal should takes bare infinitive.' },
      },
    ],
    clozeItems: [
      {
        id: 'a2-2-c1',
        before: 'Students get a twenty percent',
        after: 'with a valid card.',
        answer: 'discount',
        options: ['discount', 'luggage', 'weather', 'neighbor'],
        translation: { ru: 'Студенты получают скидку 20% по карте.', uk: 'Студенти отримують знижку 20% за карткою.', en: 'Student pricing.' },
        explanation: { ru: '20 percent + снижение цены = discount.', uk: '20 percent + знижка = discount.', en: 'Discount means a price reduction.' },
      },
    ],
    errorFixes: [
      {
        id: 'a2-2-e1',
        brokenSentence: 'Is Friday morning convenient to you?',
        options: [
          'Is Friday morning convenient for you?',
          'Is Friday morning convenient at you?',
          'Does Friday morning convenient for you?',
        ],
        correctIndex: 0,
        explanation: { ru: 'Устойчивое сочетание: convenient FOR someone.', uk: 'Стале сполучення: convenient FOR someone.', en: 'Say convenient for you.' },
      },
    ],
    reading: {
      title: { ru: 'Скидка и запись', uk: 'Знижка та запис', en: 'A Quick Appointment' },
      passageEn: 'When you book a morning appointment, the clinic is quiet and convenient. Always keep your receipt in case you want to check the student discount later.',
      question: {
        id: 'a2-2-r1',
        prompt: { ru: 'Зачем сохранять чек?', uk: 'Навіщо зберігати чек?', en: 'Why should you keep the receipt?' },
        options: ['To book a taxi', 'To check the discount later', 'To enter the park', 'To change clothes'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «in case you want to check the student discount later».', uk: 'У тексті: «check the student discount later».', en: 'To verify the student discount later.' },
      },
    },
    buildSentence: 'You should keep the receipt.',
    speakingTarget: 'Is tomorrow morning convenient for your appointment?',
    writingAnswer: 'discount',
  },
  'a2-3': {
    contrasts: [
      { wrong: 'I am looking my keys.', right: 'I am looking for my keys.', note: { ru: 'Предлог for обязателен (= искать).', uk: 'Прийменник for обов’язковий (= шукати).', en: 'Look for means search.' } },
    ],
    grammarChecks: [
      {
        id: 'a2-3-g1',
        prompt: { ru: 'Что значит фраза "get along with neighbors"?', uk: 'Що означає фраза "get along with neighbors"?', en: 'What does "get along with" mean?' },
        options: ['Move away from', 'Have a good relationship with', 'Look after pets', 'Turn off lights'],
        correctIndex: 1,
        explanation: { ru: 'get along with = хорошо ладить с кем-то.', uk: 'get along with = добре ладнати з кимось.', en: 'To have a friendly relationship.' },
      },
    ],
    clozeItems: [
      {
        id: 'a2-3-c1',
        before: 'Please',
        after: 'the light when you enter the room.',
        answer: 'turn on',
        options: ['turn on', 'look for', 'get along', 'take care'],
        translation: { ru: 'Пожалуйста, включи свет, когда войдёшь.', uk: 'Будь ласка, увімкни світло, коли зайдеш.', en: 'Everyday phrasal verb.' },
        explanation: { ru: 'turn on = включить прибор или свет.', uk: 'turn on = увімкнути прилад або світло.', en: 'Turn on means switch on.' },
      },
    ],
    errorFixes: [
      {
        id: 'a2-3-e1',
        brokenSentence: 'She takes care about her younger brother.',
        options: [
          'She takes care of her younger brother.',
          'She takes care for her younger brother.',
          'She takes care at her younger brother.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Правильный предлог — take care OF.', uk: 'Правильний прийменник — take care OF.', en: 'Always pair take care with of.' },
      },
    ],
    reading: {
      title: { ru: 'Новые соседи', uk: 'Нові сусіди', en: 'Friendly Neighbors' },
      passageEn: 'When we moved in, we were looking for a quiet street. Luckily, we get along well with our neighbors. They even take care of our plants when we travel.',
      question: {
        id: 'a2-3-r1',
        prompt: { ru: 'Как помогают соседи во время поездок?', uk: 'Як допомагають сусіди під час поїздок?', en: 'How do the neighbors help?' },
        options: ['They drive to the airport', 'They take care of the plants', 'They cook dinner', 'They clean the room'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «take care of our plants».', uk: 'У тексті: «take care of our plants».', en: 'They water and look after the plants.' },
      },
    },
    buildSentence: 'I am looking for my keys.',
    speakingTarget: 'We get along really well with our neighbors.',
    writingAnswer: 'look for',
  },
  'a2-4': {
    contrasts: [
      { wrong: 'I decide tomorrow.', right: 'I am deciding tomorrow.', note: { ru: 'Договорённость/план на завтра → Present Continuous.', uk: 'План на завтра → Present Continuous.', en: 'Use be + -ing for near-future plans.' } },
    ],
    grammarChecks: [
      {
        id: 'a2-4-g1',
        prompt: { ru: 'Какое предложение описывает твёрдый план на вечер?', uk: 'Яке речення описує чіткий план на вечір?', en: 'Which shows a confirmed arrangement?' },
        options: ['We are meeting at six tonight.', 'We met at six tonight.', 'We meeting at six tonight.', 'We meets at six tonight.'],
        correctIndex: 0,
        explanation: { ru: 'am/is/are + V-ing передаёт согласованный план.', uk: 'am/is/are + V-ing передає узгоджений план.', en: 'Present Continuous expresses confirmed plans.' },
      },
    ],
    clozeItems: [
      {
        id: 'a2-4-c1',
        before: 'I am trying to',
        after: 'my speaking speed every week.',
        answer: 'improve',
        options: ['improve', 'crowded', 'advice', 'borrow'],
        translation: { ru: 'Я стараюсь улучшать скорость речи каждую неделю.', uk: 'Я намагаюся покращувати швидкість мовлення щотижня.', en: 'Skill growth.' },
        explanation: { ru: 'После to нужен глагол improve (улучшать).', uk: 'Після to потрібне дієслово improve.', en: 'Improve fits as the action verb.' },
      },
    ],
    reading: {
      title: { ru: 'Полезный совет', uk: 'Корисна порада', en: 'Better Habits' },
      passageEn: 'My doctor gave me simple advice: walk outside daily and eat healthy food. Next month I am joining a swimming group to improve my energy.',
      question: {
        id: 'a2-4-r1',
        prompt: { ru: 'Куда автор планирует пойти в следующем месяце?', uk: 'Куди автор планує піти наступного місяця?', en: 'What is the author joining next month?' },
        options: ['A chess club', 'A swimming group', 'A music class', 'A cooking course'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «joining a swimming group».', uk: 'У тексті: «joining a swimming group».', en: 'A swimming group.' },
      },
    },
    buildSentence: 'I am improving my English daily.',
    speakingTarget: 'Thanks for your advice, I am deciding tomorrow.',
    writingAnswer: 'improve',
  },

  /* ===================== B1 ===================== */
  'b1-1': {
    contrasts: [
      { wrong: 'I have achieved it last year.', right: 'I achieved it last year.', note: { ru: 'last year — законченный момент → только Past Simple.', uk: 'last year — завершений час → лише Past Simple.', en: 'Specific past times require Past Simple.' } },
      { wrong: 'She lives here since 2021.', right: 'She has lived here since 2021.', note: { ru: 'С since/for до настоящего момента нужен Present Perfect.', uk: 'З since/for потрібен Present Perfect.', en: 'Use Present Perfect for duration until now.' } },
    ],
    grammarChecks: [
      {
        id: 'b1-1-g1',
        prompt: { ru: 'Заполните пропуск: "I ___ in three countries so far."', uk: 'Заповніть пропуск: "I ___ in three countries so far."', en: 'Complete: "I ___ in three countries so far."' },
        options: ['lived', 'have lived', 'am living', 'was live'],
        correctIndex: 1,
        explanation: { ru: 'Маркер so far («на данный момент») требует Present Perfect.', uk: 'Маркер so far вимагає Present Perfect.', en: 'So far signals unfinished time → Present Perfect.' },
      },
      {
        id: 'b1-1-g2',
        prompt: { ru: 'Выберите правильный предлог: "___ five years"', uk: 'Оберіть правильний прийменник: "___ five years"', en: 'Choose: "She has worked here ___ five years."' },
        options: ['since', 'for', 'from', 'ago'],
        correctIndex: 1,
        explanation: { ru: 'for ставится с длительностью (5 лет), since — с точкой старта.', uk: 'for — з тривалістю, since — з точкою старту.', en: 'Use for with a duration.' },
      },
    ],
    clozeItems: [
      {
        id: 'b1-1-c1',
        before: 'Regular practice builds lasting',
        after: 'before job interviews.',
        answer: 'confidence',
        options: ['confidence', 'deadline', 'receipt', 'luggage'],
        translation: { ru: 'Регулярная практика развивает уверенность перед собеседованиями.', uk: 'Регулярна практика формує впевненість перед співбесідами.', en: 'Career growth.' },
        explanation: { ru: 'builds confidence = формирует уверенность.', uk: 'builds confidence = формує впевненість.', en: 'Confidence collocates with build.' },
      },
    ],
    errorFixes: [
      {
        id: 'b1-1-e1',
        brokenSentence: 'We have met that client two months ago.',
        options: [
          'We met that client two months ago.',
          'We have met that client since two months ago.',
          'We were meet that client two months ago.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Два месяца назад (ago) — точная прошлая дата → Past Simple.', uk: 'ago — точна минула дата → Past Simple.', en: 'Ago always triggers Past Simple.' },
      },
    ],
    reading: {
      title: { ru: 'Первый опыт в команде', uk: 'Перший досвід у команді', en: 'Gaining Confidence' },
      passageEn: 'Over the past year, Nadia has gained real project experience. Last spring she led her first presentation and achieved strong feedback. Every new opportunity helped her build confidence without waiting for perfection.',
      question: {
        id: 'b1-1-r1',
        prompt: { ru: 'Когда Надя провела первую презентацию?', uk: 'Коли Надя провела першу презентацію?', en: 'When did Nadia lead her first presentation?' },
        options: ['Yesterday', 'Last spring', 'Two weeks ago', 'Last winter'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «Last spring she led her first presentation».', uk: 'У тексті: «Last spring she led her first presentation».', en: 'Last spring.' },
      },
    },
    buildSentence: 'She has gained five years of experience.',
    speakingTarget: 'I have improved my confidence since last spring.',
    writingAnswer: 'confidence',
  },
  'b1-2': {
    contrasts: [
      { wrong: 'You mustn’t pay if it is free.', right: 'You don’t have to pay if it is free.', note: { ru: 'don’t have to = не обязательно; mustn’t = запрещено.', uk: 'don’t have to = не обов’язково; mustn’t = заборонено.', en: 'Optional vs forbidden.' } },
    ],
    grammarChecks: [
      {
        id: 'b1-2-g1',
        prompt: { ru: 'Что значит "You don’t have to join the call"?', uk: 'Що означає "You don’t have to join the call"?', en: 'What does "You don’t have to join" mean?' },
        options: ['It is strictly forbidden', 'It is optional', 'You must arrive early', 'The call was cancelled'],
        correctIndex: 1,
        explanation: { ru: 'don’t have to выражает отсутствие обязанности.', uk: 'don’t have to означає відсутність обов’язку.', en: 'No obligation — joining is optional.' },
      },
    ],
    clozeItems: [
      {
        id: 'b1-2-c1',
        before: 'A',
        after: 'teammate always respects the deadline.',
        answer: 'reliable',
        options: ['reliable', 'flexible', 'crowded', 'ambiguous'],
        translation: { ru: 'Надёжный коллега всегда соблюдает дедлайн.', uk: 'Надійний колега завжди дотримується дедлайну.', en: 'Workplace trust.' },
        explanation: { ru: 'reliable = тот, на кого можно положиться.', uk: 'reliable = той, на кого можна покластися.', en: 'Reliable means dependable.' },
      },
    ],
    errorFixes: [
      {
        id: 'b1-2-e1',
        brokenSentence: 'She has to finishes the draft by Friday.',
        options: [
          'She has to finish the draft by Friday.',
          'She has to finishing the draft by Friday.',
          'She have to finish the draft by Friday.',
        ],
        correctIndex: 0,
        explanation: { ru: 'После has to ставится базовый глагол без -s: finish.', uk: 'Після has to ставиться базове дієслово: finish.', en: 'Use bare verb finish after has to.' },
      },
    ],
    reading: {
      title: { ru: 'Гибкий график без хаоса', uk: 'Гнучкий графік без хаосу', en: 'Flexible Yet Reliable' },
      passageEn: 'Our team keeps a flexible schedule, yet everyone must meet the Friday deadline. You do not have to work late if you plan clearly on Monday. Managers encourage honest updates early.',
      question: {
        id: 'b1-2-r1',
        prompt: { ru: 'Что обязательно для всех в команде?', uk: 'Що обов’язково для всіх у команді?', en: 'What is required for everyone?' },
        options: ['Working late nightly', 'Meeting the Friday deadline', 'Sitting in one office', 'Daily overtime'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «everyone must meet the Friday deadline».', uk: 'У тексті: «everyone must meet the Friday deadline».', en: 'Meeting the Friday deadline.' },
      },
    },
    buildSentence: 'We must meet the Friday deadline.',
    speakingTarget: 'A reliable team encourages honest updates.',
    writingAnswer: 'deadline',
  },
  'b1-3': {
    contrasts: [
      { wrong: 'If it will rain, we will stay home.', right: 'If it rains, we will stay home.', note: { ru: 'В условии после if ставится Present Simple, НЕ will.', uk: 'В умові після if НЕ ставиться will.', en: 'Never use will inside the if-clause.' } },
    ],
    grammarChecks: [
      {
        id: 'b1-3-g1',
        prompt: { ru: 'Выберите правильный First Conditional:', uk: 'Оберіть правильний First Conditional:', en: 'Pick the accurate First Conditional:' },
        options: [
          'If we will recycle, the city stays cleaner.',
          'If we recycle, the city will stay cleaner.',
          'If we recycled, the city will stay cleaner.',
          'If we recycle, the city stayed cleaner.',
        ],
        correctIndex: 1,
        explanation: { ru: 'Формула: If + Present Simple, will + V.', uk: 'Формула: If + Present Simple, will + V.', en: 'If + present simple, will + base verb.' },
      },
    ],
    clozeItems: [
      {
        id: 'b1-3-c1',
        before: 'Success often',
        after: 'on the small habits you repeat.',
        answer: 'depends',
        options: ['depends', 'avoids', 'forgets', 'borrows'],
        translation: { ru: 'Успех часто зависит от маленьких привычек.', uk: 'Успіх часто залежить від маленьких звичок.', en: 'Depend on collocation.' },
        explanation: { ru: 'depend ON = зависеть от.', uk: 'depend ON = залежати від.', en: 'Success depends on habits.' },
      },
    ],
    errorFixes: [
      {
        id: 'b1-3-e1',
        brokenSentence: 'If you will avoid plastic, waste drops fast.',
        options: [
          'If you avoid plastic, waste will drop fast.',
          'If you avoiding plastic, waste drops fast.',
          'If you avoided plastic, waste will drop fast.',
        ],
        correctIndex: 0,
        explanation: { ru: 'В части с if нужен Present Simple (avoid), а will идёт во второй части.', uk: 'У частині з if потрібен Present Simple.', en: 'Use avoid in the if-clause and will in the result.' },
      },
    ],
    reading: {
      title: { ru: 'Маленькие решения и экология', uk: 'Маленькі рішення та екологія', en: 'Small Choices Matter' },
      passageEn: 'Protecting the environment depends on realistic choices. If a town builds safer bike lanes, more residents will avoid short car trips. When you make a decision that saves energy every day, small steps add up quickly.',
      question: {
        id: 'b1-3-r1',
        prompt: { ru: 'Что случится, если город построит безопасные велодорожки?', uk: 'Що станеться, якщо місто збудує велодоріжки?', en: 'What happens with safer bike lanes?' },
        options: ['Traffic gets worse', 'More people will avoid short car trips', 'Bikes become banned', 'Stores close early'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «more residents will avoid short car trips».', uk: 'У тексті: «more residents will avoid short car trips».', en: 'More residents will avoid short car trips.' },
      },
    },
    buildSentence: 'If we recycle we will protect nature.',
    speakingTarget: 'The result depends on the decision we make today.',
    writingAnswer: 'environment',
  },
  'b1-4': {
    contrasts: [
      { wrong: 'Carry on to read.', right: 'Carry on reading.', note: { ru: 'После предлога on идёт герундий (-ing).', uk: 'Після прийменника on йде герундій (-ing).', en: 'Preposition on requires -ing.' } },
    ],
    grammarChecks: [
      {
        id: 'b1-4-g1',
        prompt: { ru: 'Заполните пропуск: "Do not give up ___."', uk: 'Заповніть пропуск: "Do not give up ___."', en: 'Complete: "Do not give up ___."' },
        options: ['to try', 'trying', 'try', 'tried'],
        correctIndex: 1,
        explanation: { ru: 'give up + V-ing (перестать делать что-то).', uk: 'give up + V-ing.', en: 'Use verb-ing after give up.' },
      },
    ],
    clozeItems: [
      {
        id: 'b1-4-c1',
        before: 'We nearly',
        after: 'time during the final task.',
        answer: 'ran out of',
        options: ['ran out of', 'gave up', 'got along', 'turned on'],
        translation: { ru: 'У нас чуть не закончилось время на последнем задании.', uk: 'У нас ледь не закінчився час на останньому завданні.', en: 'Exam pacing.' },
        explanation: { ru: 'run out of = исчерпать запас (времени, идей).', uk: 'run out of = вичерпати запас.', en: 'Run out of means have none left.' },
      },
    ],
    errorFixes: [
      {
        id: 'b1-4-e1',
        brokenSentence: 'She decided to carry on to practice aloud.',
        options: [
          'She decided to carry on practicing aloud.',
          'She decided carry on practicing aloud.',
          'She decided to carry on practice aloud.',
        ],
        correctIndex: 0,
        explanation: { ru: 'carry on требует V-ing: practicing.', uk: 'carry on вимагає V-ing: practicing.', en: 'Carry on + gerund.' },
      },
    ],
    reading: {
      title: { ru: 'Как не бросить учёбу', uk: 'Як не кинути навчання', en: 'Keeping Momentum' },
      passageEn: 'Every learner runs out of motivation sometimes. Instead of giving up, figure out what makes the session too heavy. Short five-minute steps make it easy to carry on learning consistently.',
      question: {
        id: 'b1-4-r1',
        prompt: { ru: 'Что советует автор вместо того, чтобы сдаваться?', uk: 'Що радить автор замість того, щоб здаватися?', en: 'What does the author suggest instead of giving up?' },
        options: ['Buying thicker books', 'Figuring out what feels too heavy', 'Stopping for a month', 'Studying four hours straight'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «figure out what makes the session too heavy».', uk: 'У тексті: «figure out what makes the session too heavy».', en: 'Diagnose what makes the session feel heavy.' },
      },
    },
    buildSentence: 'Please carry on reading aloud.',
    speakingTarget: 'We can figure out the solution if we carry on practicing.',
    writingAnswer: 'figure out',
  },
};
