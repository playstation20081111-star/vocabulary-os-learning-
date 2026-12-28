import type { ExamQuestion } from '../contracts/models.ts';

const p = (ru: string, uk: string, en: string) => ({ ru, uk, en });

/**
 * Full-length NMT/ZNO authentic-format question pools grouped strictly by Tasks 1–6:
 *  - Task 1 (Q1–5): Reading — Visual ads, notices, tickets, signs, schedules (5)
 *  - Task 2 (Q6–10): Reading — Passage detailed comprehension MCQ (5)
 *  - Task 3 (Q11–16): Reading — Short texts / matching statements (6)
 *  - Task 4 (Q17–22): Use of English — Lexical gap-fill (6)
 *  - Task 5 (Q23–27): Use of English — Grammar gap-fill (5)
 *  - Task 6 (Q28–32): Use of English — Collocations, phrasal verbs & syntax (5)
 *  Total = 32 questions per full NMT / ZNO variant!
 */

const TASK1_VISUAL_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'poster',
      badge: 'MUSEUM PASS · NOTICE',
      title: 'Night at the History Gallery',
      lines: [
        'Friday 24 October · 19:00 – 23:00',
        'Students & seniors: 50% off with valid ID',
        'Guided tours start every hour on the hour',
      ],
      footer: 'Photography without flash is welcome',
    },
    prompt: p(
      'Какое утверждение верно согласно афише?',
      'Яке твердження правильне згідно з афішею?',
      'Which statement is TRUE according to the poster?'
    ),
    options: [
      'Flash photography is required inside.',
      'Tours begin every thirty minutes.',
      'Students get half-price tickets with an ID.',
      'The gallery closes at 19:00 sharp.',
    ],
    correctIndex: 2,
    explanation: p(
      'В тексте сказано: «Students & seniors: 50% off with valid ID».',
      'У тексті зазначено: «Students & seniors: 50% off with valid ID».',
      'Students receive a 50% discount when showing valid ID.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'ticket',
      badge: 'RAIL EXPRESS · E-TICKET',
      title: 'Kyiv-Pasazhyrskyi → Lviv',
      lines: [
        'Departure: 07:15 · Platform 3 · Car 5, Seat 28',
        'Boarding ends 5 minutes before departure',
        'Large luggage rack available near doors',
      ],
      footer: 'Keep this QR code ready for inspection',
    },
    prompt: p(
      'Когда пассажиру нужно быть в вагоне?',
      'Коли пасажиру потрібно бути у вагоні?',
      'When must the passenger board the train?'
    ),
    options: [
      'No later than 07:10.',
      'After 07:15 on Platform 5.',
      'Only if carrying small luggage.',
      'Thirty minutes after departure.',
    ],
    correctIndex: 0,
    explanation: p(
      'Отправление в 07:15, посадка заканчивается за 5 минут → до 07:10.',
      'Відправлення о 07:15, посадка закінчується за 5 хвилин → до 07:10.',
      'Boarding closes 5 minutes before the 07:15 departure (07:10).'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'notice',
      badge: 'SPORTS CENTRE · ALERT',
      title: 'Pool Maintenance Schedule',
      lines: [
        'Main swimming pool closed: Monday – Wednesday',
        'Gym & yoga studios remain open as usual',
        'Monthly members receive 3 extra days free',
      ],
      footer: 'Reopening Thursday at 06:30',
    },
    prompt: p(
      'Что остаётся доступным в понедельник?',
      'Що залишається доступним у понеділок?',
      'What stays open on Monday?'
    ),
    options: [
      'The main swimming pool.',
      'Only the reception desk.',
      'The gym and yoga studios.',
      'Nothing until Friday.',
    ],
    correctIndex: 2,
    explanation: p(
      'Указано: «Gym & yoga studios remain open as usual».',
      'Зазначено: «Gym & yoga studios remain open as usual».',
      'The notice states the gym and yoga studios stay open as usual.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'sign',
      badge: 'BIKE LANE · RULES',
      title: 'Shared Riverfront Path',
      lines: [
        'Maximum speed for e-scooters: 15 km/h',
        'Pedestrians always have right of way',
        'Use bell when overtaking on the left',
      ],
      footer: 'Thank you for keeping everyone safe',
    },
    prompt: p(
      'Кто имеет приоритет на дорожке?',
      'Хто має пріоритет на доріжці?',
      'Who has priority on this path?'
    ),
    options: [
      'Fast e-scooters.',
      'Pedestrians.',
      'Delivery vans.',
      'Cyclists overtaking on the right.',
    ],
    correctIndex: 1,
    explanation: p(
      'На знаке прямо написано: «Pedestrians always have right of way».',
      'На знаку прямо написано: «Pedestrians always have right of way».',
      'Pedestrians always have the right of way.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'schedule',
      badge: 'BOOK CLUB · SPRING',
      title: 'Weekly Reading Circles',
      lines: [
        'Tue 18:30 — Modern Sci-Fi (Online)',
        'Thu 19:00 — Classic Essays (Cafe Oak)',
        'Sat 11:00 — Spoken English Corner (Park)',
      ],
      footer: 'No fee · Just bring your favourite book',
    },
    prompt: p(
      'Где проходит встреча в субботу?',
      'Де відбувається зустріч у суботу?',
      'Where does the Saturday session take place?'
    ),
    options: ['Online via video', 'Inside Cafe Oak', 'At the Park', 'At the city cinema'],
    correctIndex: 2,
    explanation: p(
      '«Sat 11:00 — Spoken English Corner (Park)».',
      '«Sat 11:00 — Spoken English Corner (Park)».',
      'The Saturday Spoken English Corner meets in the Park.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'poster',
      badge: 'ECO MARKET · AD',
      title: 'Zero-Waste Weekend Fair',
      lines: [
        'Bring reusable bags for 10% off produce',
        'Free glass jar refill station near Gate B',
        'Live acoustic music from 14:00 to 17:00',
      ],
      footer: 'Open rain or shine · City Square',
    },
    prompt: p(
      'Как получить скидку 10% на овощи?',
      'Як отримати знижку 10% на продукти?',
      'How do shoppers earn a 10% discount?'
    ),
    options: [
      'By arriving after 17:00.',
      'By bringing reusable bags.',
      'By playing live music.',
      'By entering through Gate A only.',
    ],
    correctIndex: 1,
    explanation: p(
      '«Bring reusable bags for 10% off produce».',
      '«Bring reusable bags for 10% off produce».',
      'Shoppers get 10% off when bringing reusable bags.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 1,
    visual: {
      kind: 'notice',
      badge: 'UNIVERSITY · IT DESK',
      title: 'Campus Wi-Fi Upgrade',
      lines: [
        'Brief interruptions expected Sat 02:00 – 04:00',
        'Save online drafts before logging out',
        'New speed reaches 1 Gbps in all dorms',
      ],
      footer: 'Support: helpdesk@uni.edu',
    },
    prompt: p(
      'Что рекомендуется сделать до обновления?',
      'Що рекомендується зробити до оновлення?',
      'What are students advised to do before the upgrade?'
    ),
    options: [
      'Buy a new router.',
      'Save their online drafts.',
      'Avoid the dorms all weekend.',
      'Change their phone numbers.',
    ],
    correctIndex: 1,
    explanation: p(
      'Совет в объявлении: «Save online drafts before logging out».',
      'Порада в оголошенні: «Save online drafts before logging out».',
      'They are told to save online drafts beforehand.'
    ),
  },
];

const TASK2_PASSAGE_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'For decades, scientists assumed that adult brains could not grow new neurons. Modern imaging has overturned that view: regular aerobic exercise, curiosity-driven learning, and deep sleep all stimulate neuroplasticity, allowing people to acquire complex skills well into later life.',
    prompt: p(
      'Какое открытие опровергло старое убеждение?',
      'Яке відкриття спростувало старе переконання?',
      'Which finding overturned the old belief?'
    ),
    options: [
      'Only children benefit from sleep.',
      'Adult brains remain capable of adapting and forming new connections.',
      'Exercise harms memory in older adults.',
      'Learning stops completely after age twenty-five.',
    ],
    correctIndex: 1,
    explanation: p(
      'Нейропластичность позволяет взрослому мозгу развиваться и осваивать новые навыки.',
      'Нейропластичність дозволяє дорослому мозку розвиватися та опановувати нові навички.',
      'Modern imaging showed adult brains retain neuroplasticity.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'When Lisbon introduced affordable tram-and-bike bundles, commuters initially doubted the idea. Within eighteen months, morning car congestion along the river dropped by 22 percent, and small cafés near transit stops reported noticeably busier weekday mornings.',
    prompt: p(
      'Какой неожиданный плюс заметили рядом с остановками?',
      'Яку несподівану перевагу помітили біля зупинок?',
      'What positive side effect occurred near transit stops?'
    ),
    options: [
      'Tram tickets tripled in price.',
      'Local cafés saw more morning customers.',
      'Bikes were banned along the river.',
      'Car traffic doubled during weekends.',
    ],
    correctIndex: 1,
    explanation: p(
      'В тексте: «small cafés near transit stops reported noticeably busier weekday mornings».',
      'У тексті: «small cafés near transit stops reported noticeably busier weekday mornings».',
      'Small cafés near stops became noticeably busier on weekday mornings.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'Vertical farms stack trays of leafy greens under energy-saving LED lights inside converted warehouses. Because water circulates in a closed loop, these indoor sites consume up to 90 percent less water than traditional open fields while producing harvests regardless of weather.',
    prompt: p(
      'Почему вертикальные фермы экономят воду?',
      'Чому вертикальні ферми економлять воду?',
      'Why do vertical farms save water?'
    ),
    options: [
      'They grow plants without any water.',
      'Water is recycled inside a closed loop.',
      'They rely exclusively on heavy storms.',
      'They only operate during winter.',
    ],
    correctIndex: 1,
    explanation: p(
      '«Because water circulates in a closed loop» — вода циркулирует по замкнутому контуру.',
      '«Because water circulates in a closed loop» — вода циркулює в замкнутому контурі.',
      'Their closed-loop circulation reuses water continuously.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'Many language learners overestimate how much time fluency requires per day. Research on spaced repetition shows that fifteen focused minutes every evening consistently outperforms a single three-hour marathon squeezed into Sunday afternoon.',
    prompt: p(
      'Что эффективнее по данным исследований?',
      'Що ефективніше за даними досліджень?',
      'According to the text, which study habit works better?'
    ),
    options: [
      'Studying three hours once a week.',
      'Practising fifteen focused minutes daily.',
      'Skipping reviews after mastering a word.',
      'Reading without listening or speaking.',
    ],
    correctIndex: 1,
    explanation: p(
      'Короткие ежедневные сессии стабильно обгоняют редкие длинные марафоны.',
      'Короткі щоденні сесії стабільно випереджають рідкі довгі марафони.',
      'Consistent 15-minute daily sessions outperform a 3-hour weekly cram.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'In coastal Norway, engineers built floating solar arrays capable of flexing gently with ocean waves. Unlike rigid rooftop panels, the flexible rings shed salt spray automatically and stay cooler because of the water beneath them, boosting output on sunny summer days.',
    prompt: p(
      'Что повышает выработку плавающих панелей летом?',
      'Що підвищує виробіток плавучих панелей улітку?',
      'What improves the output of floating panels in summer?'
    ),
    options: [
      'Thick layers of salt.',
      'Cooling from the water underneath.',
      'Rigid concrete walls.',
      'Reduced sunlight duration.',
    ],
    correctIndex: 1,
    explanation: p(
      'Вода под панелями охлаждает их, что повышает выработку энергии.',
      'Вода під панелями охолоджує їх, що підвищує виробіток енергії.',
      'The water underneath cools the panels, boosting summer efficiency.'
    ),
  },
  {
    part: 'reading',
    taskGroup: 2,
    passage:
      'Astronomers studying exoplanets do not usually see them directly. Instead, they measure tiny dips in a star’s brightness whenever a planet crosses in front of it. That brief shadow can reveal both the planet’s size and clues about its atmosphere.',
    prompt: p(
      'Как астрономы чаще всего обнаруживают экзопланеты?',
      'Як астрономи найчастіше виявляють екзопланети?',
      'How do astronomers usually detect exoplanets?'
    ),
    options: [
      'By landing probes directly on them.',
      'By tracking slight dips in a star’s brightness.',
      'By listening to radio music from space.',
      'By comparing cloud colours on Earth.',
    ],
    correctIndex: 1,
    explanation: p(
      'Измеряют крошечные снижения яркости звезды, когда планета проходит перед ней.',
      'Вимірюють крихітні зниження яскравості зірки, коли планета проходить перед нею.',
      'They measure tiny dips in starlight when a planet transits.'
    ),
  },
];

const TASK3_MATCHING_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph A: "Swap instead of buying new! Bring clean jackets or jeans on Sunday and leave with fresh finds without spending a penny."',
    prompt: p(
      'Какой заголовок лучше всего подходит к абзацу A?',
      'Який заголовок найкраще підходить до абзацу A?',
      'Which heading best matches Paragraph A?'
    ),
    options: ['Free Clothes Exchange', 'Luxury Tailoring Shop', 'Winter Ski Rental', 'Online Shoe Delivery'],
    correctIndex: 0,
    explanation: p('Ключ — «Swap instead of buying new» (бесплатный обмен одеждой).', 'Ключ — «Swap instead of buying new» (безкоштовний обмін одягом).', 'The text invites readers to swap clothes for free.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph B: "Our quiet fourth-floor booths feature power sockets, acoustic foam, and ultra-fast fibre internet — ideal for remote calls."',
    prompt: p(
      'Для кого предназначено это пространство?',
      'Для кого призначений цей простір?',
      'Who is this space designed for?'
    ),
    options: ['Orchestra rehearsals', 'Remote workers needing calls', 'Indoor football teams', 'Cooking workshops'],
    correctIndex: 1,
    explanation: p('Тихие кабинки с шумоизоляцией и интернетом — для созвонов.', 'Тихі кабінки із шумоізоляцією та інтернетом — для дзвінків.', 'Acoustic booths and fast internet suit remote video calls.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph C: "If you leave your bag at home, scan the barcode at the entrance to borrow a durable canvas tote and return it next visit."',
    prompt: p(
      'Какое утверждение соответствует абзацу C?',
      'Яке твердження відповідає абзацу C?',
      'Which statement matches Paragraph C?'
    ),
    options: [
      'Bags are permanently gifted to newcomers.',
      'Shoppers can borrow a reusable bag using a barcode.',
      'Entry is banned without a plastic bag.',
      'Canvas totes must be purchased online.',
    ],
    correctIndex: 1,
    explanation: p('Можно одолжить сумку по штрихкоду и вернуть в следующий раз.', 'Можна позичити сумку за штрихкодом і повернути наступного разу.', 'A barcode allows borrowing and returning a tote bag.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph D: "Before publishing any article, two independent editors verify every statistic against original public datasets."',
    prompt: p(
      'Какой главный принцип редакции описан в D?',
      'Який головний принцип редакції описано в D?',
      'What editorial principle is highlighted in D?'
    ),
    options: ['Speed over accuracy', 'Rigorous fact-checking', 'Anonymous rumours', 'Paid promotions'],
    correctIndex: 1,
    explanation: p('Два независимых редактора проверяют каждую цифру.', 'Два незалежні редактори перевіряють кожну цифру.', 'Two editors verify every figure against primary data.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph E: "Planting native wildflowers along motorway edges gives pollinators safe corridors across otherwise fragmented farmland."',
    prompt: p(
      'Зачем вдоль дорог высаживают дикие цветы?',
      'Навіщо вздовж доріг висаджують дикі квіти?',
      'Why are wildflowers planted beside motorways?'
    ),
    options: [
      'To hide traffic lights.',
      'To help pollinators move safely between habitats.',
      'To slow down emergency vehicles.',
      'To harvest rare timber.',
    ],
    correctIndex: 1,
    explanation: p('Цветы создают безопасные коридоры для опылителей.', 'Квіти створюють безпечні коридори для запилювачів.', 'They give pollinators connected corridors.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph F: "Instead of penalising typos harshly, the tutor encourages learners to read their own paragraph aloud and spot rhythm breaks."',
    prompt: p(
      'Какой метод использует преподаватель?',
      'Який метод використовує викладач?',
      'What feedback method does the tutor use?'
    ),
    options: [
      'Memorising lists in silence',
      'Reading aloud to self-edit',
      'Refusing to grade essays',
      'Copying pages ten times',
    ],
    correctIndex: 1,
    explanation: p('Ученик читает свой текст вслух, чтобы самому заметить шероховатости.', 'Учень читає свій текст уголос, щоб самому помітити нерівності.', 'Reading aloud helps learners notice and self-correct errors.'),
  },
  {
    part: 'reading',
    taskGroup: 3,
    passage:
      'Paragraph G: "Each volunteer receives a bright vest, gloves, and a map highlighting recycling drop-off points around the bay."',
    prompt: p(
      'Что описывает абзац G?',
      'Що описує абзац G?',
      'What does Paragraph G describe?'
    ),
    options: ['Beach clean-up equipment', 'Hotel breakfast menu', 'Concert ticket pricing', 'University exam rules'],
    correctIndex: 0,
    explanation: p('Жилет, перчатки и карта точек переработки — инвентарь для уборки.', 'Жилет, рукавички й карта точок переробки — інвентар для прибирання.', 'Volunteers are given gear and maps for recycling clean-up.'),
  },
];

const TASK4_VOCAB_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "The museum decided to ___ its opening hours during summer."', 'Заповніть пропуск: "The museum decided to ___ its opening hours during summer."', 'Complete the gap: "The museum decided to ___ its opening hours during summer."'),
    options: ['extend', 'prevent', 'refuse', 'borrow'],
    correctIndex: 0,
    explanation: p('«extend opening hours» — продлить часы работы.', '«extend opening hours» — продовжити години роботи.', '"Extend" collocates naturally with opening hours.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "Clear instructions helped avoid any ___ among new staff."', 'Заповніть пропуск: "Clear instructions helped avoid any ___ among new staff."', 'Complete the gap: "Clear instructions helped avoid any ___ among new staff."'),
    options: ['confusion', 'discount', 'weather', 'luggage'],
    correctIndex: 0,
    explanation: p('«avoid confusion» — избежать путаницы.', '«avoid confusion» — уникнути плутанини.', 'Clear instructions prevent confusion.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "Regular sleep has a ___ effect on concentration."', 'Заповніть пропуск: "Regular sleep has a ___ effect on concentration."', 'Complete the gap: "Regular sleep has a ___ effect on concentration."'),
    options: ['significant', 'narrow', 'crowded', 'polite'],
    correctIndex: 0,
    explanation: p('«significant effect» — значительное влияние.', '«significant effect» — значний вплив.', '"Significant effect" is a core B2 collocation.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "She managed to ___ her fear of public speaking."', 'Заповніть пропуск: "She managed to ___ her fear of public speaking."', 'Complete the gap: "She managed to ___ her fear of public speaking."'),
    options: ['overcome', 'pretend', 'afford', 'invite'],
    correctIndex: 0,
    explanation: p('«overcome fear» — преодолеть страх.', '«overcome fear» — подолати страх.', 'We "overcome" fears or obstacles.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "Please ___ me that you will lock the lab door."', 'Заповніть пропуск: "Please ___ me that you will lock the lab door."', 'Complete the gap: "Please ___ me that you will lock the lab door."'),
    options: ['assure', 'borrow', 'cancel', 'depend'],
    correctIndex: 0,
    explanation: p('«assure someone that...» — заверить кого-либо.', '«assure someone that...» — запевнити когось.', '"Assure" means promise/reassure someone directly.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "The new app is remarkably ___ even on older phones."', 'Заповніть пропуск: "The new app is remarkably ___ even on older phones."', 'Complete the gap: "The new app is remarkably ___ even on older phones."'),
    options: ['efficient', 'silent', 'fragile', 'temporary'],
    correctIndex: 0,
    explanation: p('«efficient» — эффективный, быстрый при малых ресурсах.', '«efficient» — ефективний.', '"Efficient" best describes strong software performance.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 4,
    prompt: p('Заполните пропуск: "Scientists gathered solid ___ before announcing the theory."', 'Заповніть пропуск: "Scientists gathered solid ___ before announcing the theory."', 'Complete the gap: "Scientists gathered solid ___ before announcing the theory."'),
    options: ['evidence', 'luggage', 'schedule', 'receipt'],
    correctIndex: 0,
    explanation: p('«solid evidence» — веские доказательства.', '«solid evidence» — вагомі докази.', '"Solid evidence" is standard academic English.'),
  },
];

const TASK5_GRAMMAR_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "If I ___ more free time, I would learn Japanese."', 'Оберіть правильну форму: "If I ___ more free time, I would learn Japanese."', 'Choose the correct form: "If I ___ more free time, I would learn Japanese."'),
    options: ['have', 'had', 'will have', 'am having'],
    correctIndex: 1,
    explanation: p('Second Conditional: If + Past Simple, would + V1 → had.', 'Second Conditional: If + Past Simple, would + V1 → had.', 'Unreal present uses Second Conditional (had).'),
  },
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "The historic bridge ___ in 1912."', 'Оберіть правильну форму: "The historic bridge ___ in 1912."', 'Choose the correct form: "The historic bridge ___ in 1912."'),
    options: ['built', 'was built', 'has built', 'is building'],
    correctIndex: 1,
    explanation: p('Пассивный залог в прошлом (Past Simple Passive) → was built.', 'Пасивний стан у минулому (Past Simple Passive) → was built.', 'A specific past date with passive voice requires "was built".'),
  },
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "She suggested ___ a short break before Part 2."', 'Оберіть правильну форму: "She suggested ___ a short break before Part 2."', 'Choose the correct form: "She suggested ___ a short break before Part 2."'),
    options: ['to take', 'taking', 'take', 'taken'],
    correctIndex: 1,
    explanation: p('После глагола suggest идёт герундий (-ing): taking.', 'Після дієслова suggest вживається герундій (-ing): taking.', 'The verb "suggest" is followed by a gerund: taking.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "We have lived in this town ___ 2019."', 'Оберіть правильну форму: "We have lived in this town ___ 2019."', 'Choose the correct form: "We have lived in this town ___ 2019."'),
    options: ['for', 'since', 'during', 'from'],
    correctIndex: 1,
    explanation: p('С точкой отсчёта (год 2019) используется предлог since.', 'З точкою відліку (рік 2019) використовується прийменник since.', 'Starting point in time requires "since".'),
  },
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "This essay is ___ better than my previous draft."', 'Оберіть правильну форму: "This essay is ___ better than my previous draft."', 'Choose the correct form: "This essay is ___ better than my previous draft."'),
    options: ['very', 'much', 'more', 'most'],
    correctIndex: 1,
    explanation: p('Сравнительную степень (better) усиливаем словом much (или far/a lot).', 'Вищий ступінь (better) підсилюємо словом much.', 'Use "much" to intensify a comparative adjective.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 5,
    prompt: p('Выберите верную форму: "Neither Mark ___ his sister knew the password."', 'Оберіть правильну форму: "Neither Mark ___ his sister knew the password."', 'Choose the correct form: "Neither Mark ___ his sister knew the password."'),
    options: ['or', 'nor', 'and', 'but'],
    correctIndex: 1,
    explanation: p('Парный союз: «neither ... nor ...».', 'Парний сполучник: «neither ... nor ...».', '"Neither" always pairs with "nor".'),
  },
];

const TASK6_COLLOCATION_POOL: Omit<ExamQuestion, 'id'>[] = [
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите предлог: "Our team succeeded ___ solving the puzzle early."', 'Оберіть прийменник: "Our team succeeded ___ solving the puzzle early."', 'Choose the preposition: "Our team succeeded ___ solving the puzzle early."'),
    options: ['at', 'on', 'in', 'to'],
    correctIndex: 2,
    explanation: p('Устойчивая связка: «succeed in doing something».', 'Стала зв’язка: «succeed in doing something».', 'The fixed collocation is "succeed in + V-ing".'),
  },
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите фразовый глагол: "Never ___ even when a grammar topic looks tough."', 'Оберіть фразове дієслово: "Never ___ even when a grammar topic looks tough."', 'Pick the phrasal verb: "Never ___ even when a grammar topic looks tough."'),
    options: ['give up', 'turn off', 'pick up', 'put down'],
    correctIndex: 0,
    explanation: p('«give up» — сдаваться.', '«give up» — здаватися.', '"Give up" means stop trying.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите верный глагол: "I forgot to ___ a note of the deadline."', 'Оберіть правильне дієслово: "I forgot to ___ a note of the deadline."', 'Choose the verb: "I forgot to ___ a note of the deadline."'),
    options: ['do', 'make', 'say', 'tell'],
    correctIndex: 1,
    explanation: p('Устойчивое выражение: «make a note of».', 'Сталий вираз: «make a note of».', 'We say "make a note of something".'),
  },
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите верный союз: "___ the heavy rain, the outdoor concert went ahead."', 'Оберіть правильний сполучник: "___ the heavy rain, the outdoor concert went ahead."', 'Choose the linker: "___ the heavy rain, the outdoor concert went ahead."'),
    options: ['Although', 'Despite', 'Because', 'Unless'],
    correctIndex: 1,
    explanation: p('Перед существительным (the heavy rain) ставим Despite.', 'Перед іменником (the heavy rain) ставимо Despite.', '"Despite" is followed by a noun phrase.'),
  },
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите верный предлог: "She is proud ___ her steady progress."', 'Оберіть правильний прийменник: "She is proud ___ her steady progress."', 'Choose the preposition: "She is proud ___ her steady progress."'),
    options: ['for', 'with', 'of', 'about'],
    correctIndex: 2,
    explanation: p('Устойчивая связка: «be proud of».', 'Стала зв’язка: «be proud of».', 'The correct preposition is "proud of".'),
  },
  {
    part: 'use_of_english',
    taskGroup: 6,
    prompt: p('Выберите верный глагол: "We must ___ every factor into account."', 'Оберіть правильне дієслово: "We must ___ every factor into account."', 'Choose the verb: "We must ___ every factor into account."'),
    options: ['bring', 'take', 'make', 'keep'],
    correctIndex: 1,
    explanation: p('Устойчивое выражение: «take into account».', 'Сталий вираз: «take into account».', 'The idiom is "take into account".'),
  },
];

function rotateTake<T>(pool: T[], start: number, count: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(pool[(start + i) % pool.length]);
  }
  return out;
}

/**
 * Expands any NMT or ZNO exam variant into an authentic FULL 32-question test
 * strictly following Tasks 1–6 (16 Reading + 16 Use of English = 32 questions).
 */
export function buildFull32QuestionExam(
  examId: string,
  seedQuestions: ExamQuestion[],
  seedOffset: number
): ExamQuestion[] {
  const usedPrompts = new Set(seedQuestions.map((q) => q.prompt.en));
  const merged: ExamQuestion[] = [];

  const targetCounts: { group: 1 | 2 | 3 | 4 | 5 | 6; count: number; pool: Omit<ExamQuestion, 'id'>[] }[] = [
    { group: 1, count: 5, pool: TASK1_VISUAL_POOL },
    { group: 2, count: 5, pool: TASK2_PASSAGE_POOL },
    { group: 3, count: 6, pool: TASK3_MATCHING_POOL },
    { group: 4, count: 6, pool: TASK4_VOCAB_POOL },
    { group: 5, count: 5, pool: TASK5_GRAMMAR_POOL },
    { group: 6, count: 5, pool: TASK6_COLLOCATION_POOL },
  ];

  // Distribute signature seed questions into matching task groups first
  const seedVisual = seedQuestions.filter((q) => Boolean(q.visual));
  const seedPassage = seedQuestions.filter((q) => !q.visual && Boolean(q.passage));
  const seedUseOfEng = seedQuestions.filter((q) => !q.visual && !q.passage);

  const buckets: Record<number, ExamQuestion[]> = {
    1: seedVisual.slice(0, 5).map((q) => ({ ...q, taskGroup: 1 })),
    2: seedPassage.slice(0, 5).map((q) => ({ ...q, taskGroup: 2 })),
    3: [],
    4: seedUseOfEng.slice(0, 3).map((q) => ({ ...q, taskGroup: 4 })),
    5: seedUseOfEng.slice(3, 6).map((q) => ({ ...q, taskGroup: 5 })),
    6: seedUseOfEng.slice(6).map((q) => ({ ...q, taskGroup: 6 })),
  };

  for (const spec of targetCounts) {
    const bucket = buckets[spec.group];
    const needed = Math.max(0, spec.count - bucket.length);
    if (needed > 0) {
      const candidates = rotateTake(spec.pool, seedOffset + spec.group, spec.pool.length);
      for (const cand of candidates) {
        if (bucket.length >= spec.count) break;
        if (usedPrompts.has(cand.prompt.en)) continue;
        usedPrompts.add(cand.prompt.en);
        bucket.push({
          ...cand,
          id: `${examId}-t${spec.group}-${bucket.length + 1}`,
          taskGroup: spec.group,
        });
      }
      // Absolute guarantee of exact count even if seed reused every prompt
      let fallbackIdx = 0;
      while (bucket.length < spec.count) {
        const cand = spec.pool[(seedOffset + fallbackIdx) % spec.pool.length];
        bucket.push({
          ...cand,
          id: `${examId}-t${spec.group}-x${fallbackIdx + 1}`,
          taskGroup: spec.group,
        });
        fallbackIdx += 1;
      }
    }
    merged.push(...bucket.slice(0, spec.count));
  }

  return merged;
}
