import type { ExamVariant } from '../contracts/models.ts';
import { buildFull32QuestionExam } from './exams-full-bank.ts';

export const OSVITA_ARCHIVE_URL = 'https://zno.osvita.ua/english/';

/**
 * Curated interactive exam variants matching authentic official structures:
 * - Ukrainian NMT (2025, 2024, 2023, 2022): FULL 32 questions (Tasks 1–6: 16 Reading + 16 Use of English)
 * - Ukrainian ZNO (2021, 2020): FULL 32 questions with visual notices + reading + Use of English
 * - International (IELTS Academic, TOEFL iBT, Cambridge B2 First, Cambridge C1 Advanced)
 */
const BASE_EXAM_VARIANTS: ExamVariant[] = [
  /* ---------------- NMT (Ukraine) ---------------- */
  {
    id: 'nmt-2025',
    category: 'nmt',
    year: 2025,
    title: { ru: 'НМТ Английский · 2025', uk: 'НМТ Англійська · 2025', en: 'NMT English · 2025' },
    subtitle: {
      ru: 'Формат: Reading + Use of English (шкала 100–200)',
      uk: 'Формат: Reading + Use of English (шкала 100–200)',
      en: 'Format: Reading + Use of English (100–200 scale)',
    },
    level: 'B2',
    durationMinutes: 20,
    officialTaskCount: 32,
    officialNote: {
      ru: 'Тренировочный вариант в официальном формате НМТ 2025. Полный архив PDF доступен на zno.osvita.ua.',
      uk: 'Тренувальний варіант в офіційному форматі НМТ 2025. Повний архів завдань доступний на zno.osvita.ua.',
      en: 'Practice set modeled on the official 2025 NMT format. Full archive available at zno.osvita.ua.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'nmt25-1',
        part: 'reading',
        visual: {
          kind: 'poster',
          badge: 'CITY LIBRARY · NOTICE',
          title: 'Evening Coding & Language Club',
          lines: [
            'Every Wednesday · 18:00 – 19:30',
            'Room 204 · Free entry for students',
            'Bring a laptop or notebook. Tea included!',
          ],
          footer: 'Register online before Tuesday noon',
        },
        prompt: {
          ru: 'Какое утверждение соответствует объявлению?',
          uk: 'Яке твердження відповідає оголошенню?',
          en: 'Which statement matches the notice?',
        },
        options: [
          'Students must pay for tea during the meeting.',
          'You need to sign up before Tuesday afternoon.',
          'The club takes place every weekend morning.',
          'Laptops are strictly forbidden inside Room 204.',
        ],
        correctIndex: 1,
        explanation: {
          ru: 'Внизу объявления указано «Register online before Tuesday noon» — нужно зарегистрироваться до полудня вторника.',
          uk: 'Внизу оголошення зазначено «Register online before Tuesday noon» — потрібно зареєструватися до полудня вівторка.',
          en: 'The footer says "Register online before Tuesday noon", meaning sign up before Tuesday afternoon.',
        },
      },
      {
        id: 'nmt25-2',
        part: 'reading',
        passage:
          'Urban rooftop gardens have transformed grey apartment blocks into cool green spaces. Besides supplying fresh herbs and vegetables, they absorb rainwater during heavy storms and help lower indoor summer temperatures by up to three degrees.',
        prompt: {
          ru: 'Какая главная мысль абзаца?',
          uk: 'Яка головна думка абзацу?',
          en: 'What is the main idea of the paragraph?',
        },
        options: [
          'Rooftop gardens are too expensive for modern cities.',
          'Green roofs bring practical environmental benefits to cities.',
          'Heavy storms destroy most rooftop vegetables.',
          'Apartments without gardens stay cooler in winter.',
        ],
        correctIndex: 1,
        explanation: {
          ru: 'Текст перечисляет практическую пользу садов на крышах: зелень, поглощение воды и снижение температуры.',
          uk: 'Текст перелічує практичну користь садів на дахах: зелень, поглинання води та зниження температури.',
          en: 'The passage highlights concrete environmental advantages: herbs, rainwater absorption, and cooling.',
        },
      },
      {
        id: 'nmt25-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите правильную грамматическую форму: "By the time we arrived at the station, the train ___ ."',
          uk: 'Оберіть правильну граматичну форму: "By the time we arrived at the station, the train ___ ."',
          en: 'Choose the correct form: "By the time we arrived at the station, the train ___ ."',
        },
        options: ['already leaves', 'has already left', 'had already left', 'was already leaving'],
        correctIndex: 2,
        explanation: {
          ru: 'Действие произошло раньше другого действия в прошлом (arrived) → требуется Past Perfect: had already left.',
          uk: 'Дія відбулася раніше за іншу дію в минулому (arrived) → потрібен Past Perfect: had already left.',
          en: 'An action completed before another past event (arrived) requires Past Perfect: had already left.',
        },
      },
      {
        id: 'nmt25-4',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "I am really looking forward ___ my old friends in Kyiv."',
          uk: 'Заповніть пропуск: "I am really looking forward ___ my old friends in Kyiv."',
          en: 'Fill in the gap: "I am really looking forward ___ my old friends in Kyiv."',
        },
        options: ['to see', 'seeing', 'to seeing', 'for seeing'],
        correctIndex: 2,
        explanation: {
          ru: 'После устойчивого выражения look forward to слово to — это предлог, поэтому далее идёт герундий (-ing): to seeing.',
          uk: 'Після сталого виразу look forward to слово to є прийменником, тому далі вживається герундій (-ing): to seeing.',
          en: 'In "look forward to", "to" is a preposition, so it must be followed by a gerund: to seeing.',
        },
      },
      {
        id: 'nmt25-5',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите наиболее точное слово: "Taking short breaks will significantly ___ your focus during exams."',
          uk: 'Оберіть найточніше слово: "Taking short breaks will significantly ___ your focus during exams."',
          en: 'Choose the best word: "Taking short breaks will significantly ___ your focus during exams."',
        },
        options: ['avoid', 'enhance', 'borrow', 'refuse'],
        correctIndex: 1,
        explanation: {
          ru: 'enhance означает «усиливать, улучшать качество» (enhance focus — улучшать концентрацию).',
          uk: 'enhance означає «посилювати, покращувати якість» (enhance focus — покращувати концентрацію).',
          en: '"enhance" means to improve or strengthen quality, making it the natural collocation with focus.',
        },
      },
      {
        id: 'nmt25-6',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите верный вариант: "If she ___ harder last term, she would feel more confident now."',
          uk: 'Оберіть правильний варіант: "If she ___ harder last term, she would feel more confident now."',
          en: 'Choose the correct option: "If she ___ harder last term, she would feel more confident now."',
        },
        options: ['studied', 'had studied', 'studies', 'would study'],
        correctIndex: 1,
        explanation: {
          ru: 'Это смешанное условное предложение (прошлая причина → результат сейчас): If + Past Perfect (had studied), would + V.',
          uk: 'Це змішане умовне речення (минула причина → результат зараз): If + Past Perfect (had studied), would + V.',
          en: 'Mixed conditional (past condition → present result): If + had studied, would feel.',
        },
      },
    ],
  },
  {
    id: 'nmt-2024',
    category: 'nmt',
    year: 2024,
    title: { ru: 'НМТ Английский · 2024', uk: 'НМТ Англійська · 2024', en: 'NMT English · 2024' },
    subtitle: {
      ru: 'Чтение, объявления и грамматика НМТ',
      uk: 'Читання, оголошення та граматика НМТ',
      en: 'Reading, notices, and NMT grammar',
    },
    level: 'B2',
    durationMinutes: 18,
    officialTaskCount: 32,
    officialNote: {
      ru: 'Тренировочный вариант по структуре НМТ 2024 (без аудирования и эссе).',
      uk: 'Тренувальний варіант за структурою НМТ 2024 (без аудіювання та есе).',
      en: 'Practice variant structured like the 2024 NMT English block.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'nmt24-1',
        part: 'reading',
        visual: {
          kind: 'ticket',
          badge: 'MUSEUM PASS',
          title: 'Modern Art Gallery — Weekend Entry',
          lines: [
            'Valid: Saturday & Sunday, 10:00 – 18:00',
            'Includes permanent & photo exhibitions',
            'Audio guide available in 4 languages',
          ],
          footer: 'No flash photography · Non-refundable',
        },
        prompt: {
          ru: 'Что разрешено или включено в билет?',
          uk: 'Що дозволено або входить у квиток?',
          en: 'What is allowed or included with this pass?',
        },
        options: [
          'Entry on Friday evening.',
          'Getting a full refund after visiting.',
          'Seeing both permanent and photo shows.',
          'Using camera flash near paintings.',
        ],
        correctIndex: 2,
        explanation: {
          ru: 'В билете прямо указано «Includes permanent & photo exhibitions».',
          uk: 'У квитку прямо зазначено «Includes permanent & photo exhibitions».',
          en: 'The ticket states that both permanent and photo exhibitions are included.',
        },
      },
      {
        id: 'nmt24-2',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите правильный вариант: "The new bridge ___ before the end of next year."',
          uk: 'Оберіть правильний варіант: "The new bridge ___ before the end of next year."',
          en: 'Choose the right option: "The new bridge ___ before the end of next year."',
        },
        options: ['will build', 'will be built', 'is building', 'built'],
        correctIndex: 1,
        explanation: {
          ru: 'Мост строят (действие над объектом) в будущем → Future Simple Passive: will be built.',
          uk: 'Міст будують (дія над об’єктом) у майбутньому → Future Simple Passive: will be built.',
          en: 'The bridge receives the action in the future → Future Simple Passive: will be built.',
        },
      },
      {
        id: 'nmt24-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Вставьте подходящее слово: "Everyone can participate ___ their previous experience."',
          uk: 'Вставте потрібне слово: "Everyone can participate ___ their previous experience."',
          en: 'Choose the connector: "Everyone can participate ___ their previous experience."',
        },
        options: ['although', 'regardless of', 'because', 'unless'],
        correctIndex: 1,
        explanation: {
          ru: 'Перед именной группой (their previous experience) используется предложная связка regardless of («независимо от»).',
          uk: 'Перед іменною групою (their previous experience) використовується прийменникова зв’язка regardless of («незалежно від»).',
          en: 'Before a noun phrase, "regardless of" (meaning "no matter what") fits grammatically.',
        },
      },
      {
        id: 'nmt24-4',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "My teacher suggested ___ a vocabulary notebook every day."',
          uk: 'Заповніть пропуск: "My teacher suggested ___ a vocabulary notebook every day."',
          en: 'Complete the sentence: "My teacher suggested ___ a vocabulary notebook every day."',
        },
        options: ['to keep', 'keep', 'keeping', 'kept'],
        correctIndex: 2,
        explanation: {
          ru: 'После глагола suggest следует герундий (V-ing): suggested keeping.',
          uk: 'Після дієслова suggest вживається герундій (V-ing): suggested keeping.',
          en: 'The verb "suggest" takes a gerund (-ing), not an infinitive.',
        },
      },
      {
        id: 'nmt24-5',
        part: 'reading',
        passage:
          'When learning a foreign language, short consistent sessions beat rare marathon study days. Reviewing words for fifteen minutes daily strengthens memory pathways far better than studying for three hours once a week.',
        prompt: {
          ru: 'Какой вывод следует из текста?',
          uk: 'Який висновок випливає з тексту?',
          en: 'Which conclusion is supported by the text?',
        },
        options: [
          'Studying three hours once a week is ideal.',
          'Regular short practice works better than infrequent cramming.',
          'Memory cannot improve without weekend marathons.',
          'Fifteen minutes a day is too short to learn words.',
        ],
        correctIndex: 1,
        explanation: {
          ru: 'Автор прямо сравнивает короткие регулярные сессии и редкие марафоны в пользу первых.',
          uk: 'Автор прямо порівнює короткі регулярні сесії та рідкі марафони на користь перших.',
          en: 'The text states that brief daily reviews outperform occasional multi-hour cramming.',
        },
      },
    ],
  },
  {
    id: 'nmt-2023',
    category: 'nmt',
    year: 2023,
    title: { ru: 'НМТ Английский · 2023', uk: 'НМТ Англійська · 2023', en: 'NMT English · 2023' },
    subtitle: {
      ru: 'Тренировка Reading & Use of English',
      uk: 'Тренування Reading & Use of English',
      en: 'Reading & Use of English practice',
    },
    level: 'B2',
    durationMinutes: 15,
    officialTaskCount: 32,
    officialNote: {
      ru: 'Тренировочный набор в формате НМТ 2023.',
      uk: 'Тренувальний набір у форматі НМТ 2023.',
      en: 'Practice set matching the 2023 NMT structure.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'nmt23-1',
        part: 'reading',
        visual: {
          kind: 'schedule',
          badge: 'TRAIN UPDATE',
          title: 'Platform Changes · Lviv Express',
          lines: [
            'Train 715: Platform 3 → Platform 6',
            'Departure delayed by 15 minutes (now 14:35)',
            'Please keep your ticket ready for inspection.',
          ],
        },
        prompt: {
          ru: 'Во сколько теперь отправляется поезд?',
          uk: 'О котрій годині тепер вирушає поїзд?',
          en: 'When does the train depart now?',
        },
        options: ['14:15', '14:20', '14:35', '14:50'],
        correctIndex: 2,
        explanation: {
          ru: 'В табло указано «now 14:35».',
          uk: 'На табло вказано «now 14:35».',
          en: 'The schedule update states the new departure time is 14:35.',
        },
      },
      {
        id: 'nmt23-2',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите правильную форму: "She ___ in Odesa since 2019."',
          uk: 'Оберіть правильну форму: "She ___ in Odesa since 2019."',
          en: 'Select the right form: "She ___ in Odesa since 2019."',
        },
        options: ['lives', 'lived', 'has lived', 'is living'],
        correctIndex: 2,
        explanation: {
          ru: 'Указатель since 2019 требует Present Perfect (has lived).',
          uk: 'Маркер since 2019 вимагає Present Perfect (has lived).',
          en: '"since 2019" signals an action continuing from the past to now → has lived.',
        },
      },
      {
        id: 'nmt23-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "Do not put ___ your application until the final day."',
          uk: 'Заповніть пропуск: "Do not put ___ your application until the final day."',
          en: 'Fill in the gap: "Do not put ___ your application until the final day."',
        },
        options: ['up', 'off', 'away', 'on'],
        correctIndex: 1,
        explanation: {
          ru: 'Фразовый глагол put off означает «откладывать на потом».',
          uk: 'Фразове дієслово put off означає «відкладати на потім».',
          en: 'The phrasal verb "put off" means to postpone or delay.',
        },
      },
      {
        id: 'nmt23-4',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите синоним к "reliable":',
          uk: 'Оберіть синонім до "reliable":',
          en: 'Choose the closest synonym for "reliable":',
        },
        options: ['trustworthy', 'careless', 'temporary', 'noisy'],
        correctIndex: 0,
        explanation: {
          ru: 'reliable («надёжный») близко по значению к trustworthy («заслуживающий доверия»).',
          uk: 'reliable («надійний») близьке за значенням до trustworthy («той, кому можна довіряти»).',
          en: '"trustworthy" is a direct synonym for "reliable".',
        },
      },
    ],
  },
  {
    id: 'nmt-2022',
    category: 'nmt',
    year: 2022,
    title: { ru: 'НМТ Английский · 2022', uk: 'НМТ Англійська · 2022', en: 'NMT English · 2022' },
    subtitle: {
      ru: 'Демо-формат первого года НМТ',
      uk: 'Демо-формат першого року НМТ',
      en: 'First-year NMT demo format',
    },
    level: 'B1',
    durationMinutes: 15,
    officialTaskCount: 32,
    officialNote: {
      ru: 'Практический вариант по мотивам демонстрационного теста 2022.',
      uk: 'Практичний варіант за мотивами демонстраційного тесту 2022.',
      en: 'Practice variant inspired by the 2022 demonstration test.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'nmt22-1',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите правильный вариант: "Neither Tom ___ his sister could attend the concert."',
          uk: 'Оберіть правильний варіант: "Neither Tom ___ his sister could attend the concert."',
          en: 'Choose the correct option: "Neither Tom ___ his sister could attend the concert."',
        },
        options: ['or', 'nor', 'and', 'but'],
        correctIndex: 1,
        explanation: {
          ru: 'Парная конструкция всегда neither ... nor («ни ... ни»).',
          uk: 'Парна конструкція завжди neither ... nor («ні ... ні»).',
          en: 'The correlative pair is always "neither ... nor".',
        },
      },
      {
        id: 'nmt22-2',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "He avoided ___ late by leaving home early."',
          uk: 'Заповніть пропуск: "He avoided ___ late by leaving home early."',
          en: 'Fill in the blank: "He avoided ___ late by leaving home early."',
        },
        options: ['to be', 'be', 'being', 'been'],
        correctIndex: 2,
        explanation: {
          ru: 'После глагола avoid всегда употребляется герундий (-ing): avoided being.',
          uk: 'Після дієслова avoid завжди вживається герундій (-ing): avoided being.',
          en: 'The verb "avoid" must be followed by a gerund (-ing): being.',
        },
      },
      {
        id: 'nmt22-3',
        part: 'reading',
        visual: {
          kind: 'sign',
          badge: 'SAFETY SIGN',
          title: 'Wet Floor · Please Use Side Corridor',
          lines: [
            'Cleaning in progress until 11:30',
            'Watch your step near the main stairs.',
          ],
        },
        prompt: {
          ru: 'Что рекомендуется сделать посетителям?',
          uk: 'Що рекомендується зробити відвідувачам?',
          en: 'What should visitors do?',
        },
        options: [
          'Wait outside until evening.',
          'Walk through the side corridor.',
          'Run quickly up the main stairs.',
          'Clean the floor themselves.',
        ],
        correctIndex: 1,
        explanation: {
          ru: 'На знаке написано «Please Use Side Corridor» — воспользуйтесь боковым коридором.',
          uk: 'На знаку написано «Please Use Side Corridor» — скористайтеся бічним коридором.',
          en: 'The sign directly asks visitors to use the side corridor.',
        },
      },
    ],
  },

  /* ---------------- ZNO (Ukraine) ---------------- */
  {
    id: 'zno-2021',
    category: 'zno',
    year: 2021,
    title: { ru: 'ЗНО Английский · 2021', uk: 'ЗНО Англійська · 2021', en: 'ZNO English · 2021' },
    subtitle: {
      ru: 'Визуальные объявления + Reading + Use of English',
      uk: 'Візуальні оголошення + Reading + Use of English',
      en: 'Visual notices + Reading + Use of English',
    },
    level: 'B2',
    durationMinutes: 20,
    officialTaskCount: 59,
    officialNote: {
      ru: 'Подборка заданий в стиле основной сессии ЗНО 2021. Официальный архив: zno.osvita.ua.',
      uk: 'Добірка завдань у стилі основної сесії ЗНО 2021. Офіційний архів: zno.osvita.ua.',
      en: 'Practice tasks styled on the 2021 ZNO main session. Official archive: zno.osvita.ua.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'zno21-1',
        part: 'reading',
        visual: {
          kind: 'notice',
          badge: 'VOLUNTEER CALL',
          title: 'Green Park Cleanup Day',
          lines: [
            'Sunday, April 25 · Meet at North Gate 09:30',
            'Gloves and bags are provided free of charge',
            'Bring reusable water bottles.',
          ],
          footer: 'All ages welcome · Rain date: May 2',
        },
        prompt: {
          ru: 'Что нужно принести с собой волонтёрам?',
          uk: 'Що потрібно взяти із собою волонтерам?',
          en: 'What are volunteers asked to bring?',
        },
        options: [
          'Disposable plastic gloves',
          'Trash bags from home',
          'Reusable water bottles',
          'Tickets for the North Gate',
        ],
        correctIndex: 2,
        explanation: {
          ru: 'Перчатки и пакеты выдают бесплатно, а бутылку для воды просят взять свою («Bring reusable water bottles»).',
          uk: 'Рукавички та пакети видають безкоштовно, а пляшку для води просять взяти свою («Bring reusable water bottles»).',
          en: 'Gloves and bags are provided; volunteers are asked to bring reusable water bottles.',
        },
      },
      {
        id: 'zno21-2',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите правильный вариант: "I wish I ___ more confident when speaking English."',
          uk: 'Оберіть правильний варіант: "I wish I ___ more confident when speaking English."',
          en: 'Choose the right option: "I wish I ___ more confident when speaking English."',
        },
        options: ['am', 'were', 'will be', 'have been'],
        correctIndex: 1,
        explanation: {
          ru: 'Для желания о настоящем после I wish используется Past Simple (were / was); в экзаменационном стандарте — were.',
          uk: 'Для бажання про теперішнє після I wish використовується Past Simple (were / was); у стандарті іспитів — were.',
          en: 'Wishes about the present take Past Simple subjunctive: "I wish I were".',
        },
      },
      {
        id: 'zno21-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "The book is ___ interesting that I finished it in one evening."',
          uk: 'Заповніть пропуск: "The book is ___ interesting that I finished it in one evening."',
          en: 'Fill in the blank: "The book is ___ interesting that I finished it in one evening."',
        },
        options: ['such', 'so', 'too', 'very'],
        correctIndex: 1,
        explanation: {
          ru: 'Перед прилагательным без существительного используется конструкция so + adjective + that.',
          uk: 'Перед прикметником без іменника використовується конструкція so + adjective + that.',
          en: 'Use "so + adjective + that" when no noun follows the adjective.',
        },
      },
      {
        id: 'zno21-4',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите точное слово: "Please ___ your email carefully before pressing send."',
          uk: 'Оберіть точне слово: "Please ___ your email carefully before pressing send."',
          en: 'Pick the best word: "Please ___ your email carefully before pressing send."',
        },
        options: ['scrutinise', 'ignore', 'delay', 'borrow'],
        correctIndex: 0,
        explanation: {
          ru: 'scrutinise означает «внимательно проверять, изучать детали».',
          uk: 'scrutinise означає «уважно перевіряти, вивчати деталі».',
          en: '"scrutinise" means to inspect carefully for errors or details.',
        },
      },
    ],
  },
  {
    id: 'zno-2020',
    category: 'zno',
    year: 2020,
    title: { ru: 'ЗНО Английский · 2020', uk: 'ЗНО Англійська · 2020', en: 'ZNO English · 2020' },
    subtitle: {
      ru: 'Тренировка заданий основной сессии 2020',
      uk: 'Тренування завдань основної сесії 2020',
      en: '2020 ZNO style practice set',
    },
    level: 'B2',
    durationMinutes: 15,
    officialTaskCount: 59,
    officialNote: {
      ru: 'Практический блок в формате ЗНО 2020.',
      uk: 'Практичний блок у форматі ЗНО 2020.',
      en: 'Practice module modeled on the 2020 ZNO exam.',
    },
    sourceUrl: OSVITA_ARCHIVE_URL,
    questions: [
      {
        id: 'zno20-1',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите верную форму: "Hardly ___ the door when the phone rang."',
          uk: 'Оберіть правильну форму: "Hardly ___ the door when the phone rang."',
          en: 'Choose the right form: "Hardly ___ the door when the phone rang."',
        },
        options: ['I opened', 'had I opened', 'I had opened', 'did I open'],
        correctIndex: 1,
        explanation: {
          ru: 'После Hardly в начале предложения идёт инверсия в Past Perfect: Hardly had I opened.',
          uk: 'Після Hardly на початку речення йде інверсія в Past Perfect: Hardly had I opened.',
          en: 'Negative adverbial "Hardly" at the start triggers Past Perfect inversion: had I opened.',
        },
      },
      {
        id: 'zno20-2',
        part: 'reading',
        passage:
          'Digital maps have changed how travellers explore unfamiliar cities. Yet many locals still recommend putting the phone away once in a while to notice quiet side streets and small cafés.',
        prompt: {
          ru: 'Что советуют местные жители?',
          uk: 'Що радять місцеві мешканці?',
          en: 'What do locals often suggest?',
        },
        options: [
          'Always follow the fastest GPS route.',
          'Never visit unfamiliar cities without paper maps.',
          'Occasionally unplug to discover hidden places.',
          'Avoid small cafés in side streets.',
        ],
        correctIndex: 2,
        explanation: {
          ru: 'Фраза «putting the phone away once in a while to notice quiet side streets» означает иногда откладывать телефон.',
          uk: 'Фраза «putting the phone away once in a while to notice quiet side streets» означає іноді відкладати телефон.',
          en: '"putting the phone away once in a while" means occasionally taking a break from devices.',
        },
      },
      {
        id: 'zno20-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите подходящий предлог: "Are you interested ___ joining the debate club?"',
          uk: 'Оберіть потрібний прийменник: "Are you interested ___ joining the debate club?"',
          en: 'Pick the right preposition: "Are you interested ___ joining the debate club?"',
        },
        options: ['on', 'at', 'in', 'with'],
        correctIndex: 2,
        explanation: {
          ru: 'Устойчивое сочетание: be interested in something / doing something.',
          uk: 'Стале словосполучення: be interested in something / doing something.',
          en: 'The correct dependent preposition is "interested in".',
        },
      },
    ],
  },

  /* ---------------- International Exams ---------------- */
  {
    id: 'ielts-academic',
    category: 'international',
    title: { ru: 'IELTS Academic', uk: 'IELTS Academic', en: 'IELTS Academic' },
    subtitle: {
      ru: 'Reading (True/False/NG) + Academic Vocab',
      uk: 'Reading (True/False/NG) + Academic Vocab',
      en: 'Reading (True/False/NG) + Academic Vocab',
    },
    level: 'C1',
    durationMinutes: 20,
    officialTaskCount: 40,
    officialNote: {
      ru: 'Тренировочный модуль с расчётом ориентировочного IELTS Band.',
      uk: 'Тренувальний модуль із розрахунком орієнтовного IELTS Band.',
      en: 'Practice module with estimated IELTS Band score conversion.',
    },
    questions: [
      {
        id: 'ielts-1',
        part: 'reading',
        passage:
          'Recent cognitive studies indicate that bilingual speakers often switch between tasks more swiftly than monolingual peers. Researchers attribute this edge to constant executive control required to suppress one language while using another.',
        prompt: {
          ru: 'Оцените утверждение: "Bilingual speakers outperform monolinguals in every school subject."',
          uk: 'Оцініть твердження: "Bilingual speakers outperform monolinguals in every school subject."',
          en: 'Statement: "Bilingual speakers outperform monolinguals in every school subject."',
        },
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctIndex: 2,
        explanation: {
          ru: 'В тексте говорится только о переключении между задачами; про «все школьные предметы» информации нет → NOT GIVEN.',
          uk: 'У тексті йдеться лише про перемикання між завданнями; про «всі шкільні предмети» інформації немає → NOT GIVEN.',
          en: 'The text only mentions task-switching speed, not all school subjects → NOT GIVEN.',
        },
      },
      {
        id: 'ielts-2',
        part: 'reading',
        passage:
          'Although vertical farming uses artificial lighting, closed-loop irrigation cuts water consumption by up to 90 percent compared with conventional outdoor agriculture.',
        prompt: {
          ru: 'Оцените утверждение: "Vertical farms use significantly less water than traditional farms."',
          uk: 'Оцініть твердження: "Vertical farms use significantly less water than traditional farms."',
          en: 'Statement: "Vertical farms use significantly less water than traditional farms."',
        },
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correctIndex: 0,
        explanation: {
          ru: 'Экономия воды до 90% напрямую подтверждает утверждение → TRUE.',
          uk: 'Економія води до 90% прямо підтверджує твердження → TRUE.',
          en: 'Cutting water use by up to 90% directly confirms the statement → TRUE.',
        },
      },
      {
        id: 'ielts-3',
        part: 'vocabulary',
        prompt: {
          ru: 'Выберите наиболее академичный глагол: "Strict building codes can ___ earthquake damage."',
          uk: 'Оберіть найбільш академічне дієслово: "Strict building codes can ___ earthquake damage."',
          en: 'Choose the most academic verb: "Strict building codes can ___ earthquake damage."',
        },
        options: ['mitigate', 'cut down on a bit', 'break up', 'give up'],
        correctIndex: 0,
        explanation: {
          ru: 'mitigate («смягчать, уменьшать ущерб») — классический академический глагол для IELTS Band 7–8+.',
          uk: 'mitigate («пом’якшувати, зменшувати збитки») — класичне академічне дієслово для IELTS Band 7–8+.',
          en: '"mitigate" (reduce severity) is ideal C1 academic register for IELTS.',
        },
      },
      {
        id: 'ielts-4',
        part: 'grammar',
        prompt: {
          ru: 'Выберите правильную форму: "The percentage of remote workers ___ steadily since 2020."',
          uk: 'Оберіть правильну форму: "The percentage of remote workers ___ steadily since 2020."',
          en: 'Select the right verb: "The percentage of remote workers ___ steadily since 2020."',
        },
        options: ['have risen', 'has risen', 'were rising', 'risen'],
        correctIndex: 1,
        explanation: {
          ru: 'Главное подлежащее — единственное число (The percentage), поэтому требуется has risen.',
          uk: 'Головний підмет — однина (The percentage), тому потрібно has risen.',
          en: 'The head noun "percentage" is singular, requiring "has risen".',
        },
      },
    ],
  },
  {
    id: 'toefl-ibt',
    category: 'international',
    title: { ru: 'TOEFL iBT', uk: 'TOEFL iBT', en: 'TOEFL iBT' },
    subtitle: {
      ru: 'Academic Reading & Vocabulary in Context',
      uk: 'Academic Reading & Vocabulary in Context',
      en: 'Academic Reading & Vocabulary in Context',
    },
    level: 'C1',
    durationMinutes: 18,
    officialTaskCount: 20,
    officialNote: {
      ru: 'Академические вопросы понимания текста в стиле TOEFL iBT.',
      uk: 'Академічні питання розуміння тексту в стилі TOEFL iBT.',
      en: 'Academic comprehension items modeled on TOEFL iBT.',
    },
    questions: [
      {
        id: 'toefl-1',
        part: 'vocabulary',
        passage:
          'Smart sensors have become ubiquitous across modern transit networks, reporting delays and passenger density in real time.',
        prompt: {
          ru: 'Что означает слово "ubiquitous" в данном контексте?',
          uk: 'Що означає слово "ubiquitous" у цьому контексті?',
          en: 'The word "ubiquitous" in the passage is closest in meaning to:',
        },
        options: ['extremely rare', 'present everywhere', 'difficult to repair', 'dangerously loud'],
        correctIndex: 1,
        explanation: {
          ru: 'ubiquitous означает «повсеместный, встречающийся всюду» (present everywhere).',
          uk: 'ubiquitous означає «повсюдний, такий, що зустрічається всюди» (present everywhere).',
          en: '"ubiquitous" means found or present everywhere.',
        },
      },
      {
        id: 'toefl-2',
        part: 'vocabulary',
        passage:
          'Because the initial lab results were ambiguous, the team designed a larger follow-up experiment.',
        prompt: {
          ru: 'Почему команда провела дополнительный эксперимент?',
          uk: 'Чому команда провела додатковий експеримент?',
          en: 'Why did the team design a follow-up experiment?',
        },
        options: [
          'The first results had more than one possible interpretation.',
          'The laboratory lost its equipment.',
          'The funding expired unexpectedly.',
          'The scientists already proved the conclusion.',
        ],
        correctIndex: 0,
        explanation: {
          ru: 'ambiguous = «неоднозначный, допускающий несколько трактовок».',
          uk: 'ambiguous = «неоднозначний, такий, що допускає кілька трактувань».',
          en: '"ambiguous" means unclear or open to multiple interpretations.',
        },
      },
      {
        id: 'toefl-3',
        part: 'grammar',
        prompt: {
          ru: 'Завершите академическую фразу: "Independent studies ___ the original hypothesis."',
          uk: 'Завершіть академічну фразу: "Independent studies ___ the original hypothesis."',
          en: 'Complete the sentence: "Independent studies ___ the original hypothesis."',
        },
        options: ['corroborate', 'neglect', 'hesitate', 'postpone'],
        correctIndex: 0,
        explanation: {
          ru: 'corroborate означает «подтверждать фактами и доказательствами».',
          uk: 'corroborate означає «підтверджувати фактами й доказами».',
          en: '"corroborate" means confirm or support with evidence.',
        },
      },
    ],
  },
  {
    id: 'cambridge-b2',
    category: 'international',
    title: { ru: 'Cambridge B2 First (FCE)', uk: 'Cambridge B2 First (FCE)', en: 'Cambridge B2 First (FCE)' },
    subtitle: {
      ru: 'Use of English · Multiple-Choice Cloze',
      uk: 'Use of English · Multiple-Choice Cloze',
      en: 'Use of English · Multiple-Choice Cloze',
    },
    level: 'B2',
    durationMinutes: 15,
    officialTaskCount: 52,
    officialNote: {
      ru: 'Практика точных коллокаций и грамматики формата Cambridge FCE.',
      uk: 'Практика точних колокацій і граматики формату Cambridge FCE.',
      en: 'Collocations and grammar practice in Cambridge FCE style.',
    },
    questions: [
      {
        id: 'fce-1',
        part: 'use_of_english',
        prompt: {
          ru: 'Выберите верный вариант: "It is high time you ___ thinking about your university options."',
          uk: 'Оберіть правильний варіант: "It is high time you ___ thinking about your university options."',
          en: 'Choose the right option: "It is high time you ___ thinking about your university options."',
        },
        options: ['start', 'started', 'have started', 'will start'],
        correctIndex: 1,
        explanation: {
          ru: 'После конструкции It is high time + подлежащее всегда используется Past Simple: started.',
          uk: 'Після конструкції It is high time + підмет завжди вживається Past Simple: started.',
          en: '"It is high time + subject" takes the Past Simple verb form.',
        },
      },
      {
        id: 'fce-2',
        part: 'vocabulary',
        prompt: {
          ru: 'Выберите точное слово: "Please ___ your final answer into account before submitting."',
          uk: 'Оберіть точне слово: "Please ___ your final answer into account before submitting."',
          en: 'Choose the correct collocation: "Please ___ your final answer into account before submitting."',
        },
        options: ['make', 'do', 'take', 'give'],
        correctIndex: 2,
        explanation: {
          ru: 'Устойчивое выражение: take something into account («принять во внимание»).',
          uk: 'Сталий вираз: take something into account («взяти до уваги»).',
          en: 'The fixed collocation is "take ... into account".',
        },
      },
      {
        id: 'fce-3',
        part: 'use_of_english',
        prompt: {
          ru: 'Заполните пропуск: "He was accused ___ copying the lab report."',
          uk: 'Заповніть пропуск: "He was accused ___ copying the lab report."',
          en: 'Fill in the gap: "He was accused ___ copying the lab report."',
        },
        options: ['for', 'with', 'of', 'about'],
        correctIndex: 2,
        explanation: {
          ru: 'Глагол accuse всегда требует предлог of: accused of doing something.',
          uk: 'Дієслово accuse завжди вимагає прийменник of: accused of doing something.',
          en: '"accuse" is always paired with the preposition "of".',
        },
      },
    ],
  },
  {
    id: 'cambridge-c1',
    category: 'international',
    title: { ru: 'Cambridge C1 Advanced (CAE)', uk: 'Cambridge C1 Advanced (CAE)', en: 'Cambridge C1 Advanced (CAE)' },
    subtitle: {
      ru: 'Advanced Idioms, Inversion & Nuance',
      uk: 'Advanced Idioms, Inversion & Nuance',
      en: 'Advanced Idioms, Inversion & Nuance',
    },
    level: 'C1',
    durationMinutes: 15,
    officialTaskCount: 56,
    officialNote: {
      ru: 'Продвинутый тренировочный блок уровня C1.',
      uk: 'Просунутий тренувальний блок рівня C1.',
      en: 'Advanced C1 practice module.',
    },
    questions: [
      {
        id: 'cae-1',
        part: 'vocabulary',
        prompt: {
          ru: 'Выберите идиому со значением «попасть в самую точку»:',
          uk: 'Оберіть ідіому зі значенням «потрапити в саму точку»:',
          en: 'Choose the idiom meaning "to identify the exact issue":',
        },
        options: [
          'cut corners',
          'hit the nail on the head',
          'break the ice',
          'read between the lines',
        ],
        correctIndex: 1,
        explanation: {
          ru: 'hit the nail on the head буквально означает «попасть точно в точку».',
          uk: 'hit the nail on the head буквально означає «потрапити точно в точку».',
          en: '"hit the nail on the head" means to describe something with exact accuracy.',
        },
      },
      {
        id: 'cae-2',
        part: 'grammar',
        prompt: {
          ru: 'Выберите правильную инверсию: "Not only ___ fluent, but she also writes eloquently."',
          uk: 'Оберіть правильну інверсію: "Not only ___ fluent, but she also writes eloquently."',
          en: 'Pick the correct inversion: "Not only ___ fluent, but she also writes eloquently."',
        },
        options: ['she is', 'is she', 'she was', 'was being she'],
        correctIndex: 1,
        explanation: {
          ru: 'После Not only в начале фразы используется инверсия: Not only is she fluent.',
          uk: 'Після Not only на початку речення використовується інверсія: Not only is she fluent.',
          en: '"Not only" at the start of a clause requires subject–verb inversion: is she.',
        },
      },
      {
        id: 'cae-3',
        part: 'vocabulary',
        prompt: {
          ru: 'Выберите синоним к "short-lived / temporary":',
          uk: 'Оберіть синонім до "short-lived / temporary":',
          en: 'Pick the closest synonym to "short-lived":',
        },
        options: ['ephemeral', 'meticulous', 'inevitable', 'coherent'],
        correctIndex: 0,
        explanation: {
          ru: 'ephemeral означает «мимолётный, недолговечный».',
          uk: 'ephemeral означає «мимолітний, недовговічний».',
          en: '"ephemeral" means lasting for a very short time.',
        },
      },
    ],
  },
];

export const EXAM_VARIANTS: ExamVariant[] = BASE_EXAM_VARIANTS.map((variant, idx) => {
  if (variant.category === 'nmt' || variant.category === 'zno') {
    const fullQuestions = buildFull32QuestionExam(variant.id, variant.questions, idx * 3);
    return {
      ...variant,
      durationMinutes: 60,
      officialTaskCount: 32,
      questions: fullQuestions,
    };
  }
  // Keep international tests rich with 12+ authentic questions too
  if (variant.questions.length < 12) {
    const expanded = buildFull32QuestionExam(variant.id, variant.questions, idx * 4).slice(0, 12);
    return {
      ...variant,
      durationMinutes: Math.max(variant.durationMinutes, 25),
      questions: expanded,
    };
  }
  return variant;
});
