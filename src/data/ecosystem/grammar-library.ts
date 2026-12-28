import type { GrammarTopicRecord } from '../../contracts/ecosystem.ts';

/**
 * Full 14-field Grammar Reference Library spanning Pre-A1 → C2.
 * Every topic includes: title, CEFR, detailed explanation, formula, examples (EN/RU/UK),
 * affirmative, negative, question, comparison, exceptions, common mistakes, interactive exercises, and quiz.
 */
export const GRAMMAR_LIBRARY: GrammarTopicRecord[] = [
  {
    id: 'gram-pre-a1-phonics',
    cefr: 'A0',
    category: 'structure',
    title: { ru: 'Буквы, гласные и звуки (Phonics)', uk: 'Літери, голосні й звуки (Phonics)', en: 'Alphabet, Vowels & Core Sounds' },
    explanation: {
      ru: 'В английском 26 букв, но 44 звука. Один и тот же знак читается по-разному в закрытом (cat /æ/) и открытом слоге (Kate /eɪ/). Ударные гласные звучат чётко, а безударные часто редуцируются до нейтрального /ə/ (schwa).',
      uk: 'В англійській 26 літер, але 44 звуки. Та сама літера читається по-різному в закритому (cat /æ/) і відкритому складі (Kate /eɪ/). Наголошені голосні звучать чітко, а ненаголошені часто переходять у /ə/ (schwa).',
      en: 'English has 26 letters but 44 distinct sounds. Vowels shift between short closed syllables (cat /æ/) and long silent-E syllables (Kate /eɪ/). Unstressed syllables frequently relax into the neutral schwa /ə/.',
    },
    formula: 'CVC → short vowel (hat) | CVC+e → long vowel (hate) | th → /θ/ or /ð/',
    affirmative: 'I read "cat" with /æ/ and "cake" with /eɪ/.',
    negative: 'Do not pronounce the final silent -e in "name" or "make".',
    question: 'Is the vowel in "ship" /ɪ/ short or long?',
    examples: [
      { en: 'A big cat sits on a mat.', ru: 'Большой кот сидит на коврике.', uk: 'Великий кіт сидить на килимку.' },
      { en: 'This ship is fast; that sheep is white.', ru: 'Этот корабль быстрый; та овца белая.', uk: 'Цей корабель швидкий; та вівця біла.' },
      { en: 'Thank you for the warm weather.', ru: 'Спасибо за тёплую погоду.', uk: 'Дякую за теплу погоду.' },
    ],
    comparison: {
      ru: 'В русском и украинском написание почти всегда совпадает с чтением, а в английском важно учить слово сразу с IPA-транскрипцией и аудио.',
      uk: 'В українській написання майже завжди збігається з вимовою, а в англійській важливо вчити слово одразу з IPA та аудіо.',
      en: 'Unlike phonetic writing systems, English pairs spelling with sound patterns—always learn new words alongside audio and IPA.',
    },
    exceptions: {
      ru: 'Слова have, come, love, done содержат букву -e на конце, но гласный остаётся кратким (/hæv/, /kʌm/).',
      uk: 'Слова have, come, love, done мають -e наприкінці, проте голосний лишається коротким.',
      en: 'High-frequency words like have, come, love, and done keep a short vowel despite a final silent -e.',
    },
    commonMistakes: [
      { wrong: 'I sink so. (вместо I think so)', right: 'I think so. /θɪŋk/', note: { ru: 'Звук th произносится кончиком языка между зубами, не как s/z.', uk: 'Звук th вимовляється кінчиком язика між зубами.', en: 'Place the tongue lightly between the teeth for /θ/ and /ð/.' } },
      { wrong: 'Vater / very (путаница w/v)', right: 'water /ˈwɔːtə/ vs very /ˈveri/', note: { ru: 'Для w округлите губы, для v слегка коснитесь нижней губы зубами.', uk: 'Для w округліть губи, для v торкніться нижньої губи зубами.', en: 'Round the lips for /w/; touch lower lip to upper teeth for /v/.' } },
    ],
    exercises: [
      { id: 'ex-ph-1', prompt: { ru: 'Где долгий звук /iː/?', uk: 'Де довгий звук /iː/?', en: 'Which word has the long /iː/ sound?' }, options: ['ship', 'sheep', 'sit', 'bit'], correctIndex: 1, explanation: { ru: 'ee в слове sheep даёт долгий звук /ʃiːp/.', uk: 'ee у слові sheep дає довгий /ʃiːp/.', en: 'Double e in sheep produces long /iː/.' } },
    ],
    quiz: [
      { id: 'qz-ph-1', prompt: { ru: 'Какое слово содержит немую букву k?', uk: 'Яке слово містить німу літеру k?', en: 'Which word has a silent "k"?' }, options: ['kind', 'know', 'book', 'make'], correctIndex: 1, explanation: { ru: 'В сочетании kn- буква k не читается: know /nəʊ/.', uk: 'У поєднанні kn- літера k не читається.', en: 'Initial kn- is always pronounced /n/.' } },
    ],
  },
  {
    id: 'gram-a0-to-be',
    cefr: 'A0',
    category: 'verbs',
    title: { ru: 'Глагол to be (am / is / are)', uk: 'Дієслово to be (am / is / are)', en: 'The Verb to be (am / is / are)' },
    explanation: {
      ru: 'В английском предложении обязательно нужен глагол-связка. Когда мы описываем имя, возраст, профессию, состояние или местоположение без действия, используем to be: I am, You/We/They are, He/She/It is.',
      uk: 'В англійському реченні обов’язково потрібне дієслово-зв’язка. Для імені, віку, професії, стану чи місця використовуємо to be.',
      en: 'Every English clause requires a verb. Use am, is, or are to link the subject to an identity, age, trait, feeling, or location.',
    },
    formula: 'I + am | He/She/It + is | You/We/They + are',
    affirmative: 'She is ready. / We are from Kyiv.',
    negative: 'She is not (isn’t) late. / We are not (aren’t) tired.',
    question: 'Is she ready? / Are you at home?',
    examples: [
      { en: 'I am 24 years old.', ru: 'Мне 24 года.', uk: 'Мені 24 роки.' },
      { en: 'My friends are very helpful.', ru: 'Мои друзья очень отзывчивые.', uk: 'Мої друзі дуже чуйні.' },
      { en: 'Where is the train station?', ru: 'Где вокзал?', uk: 'Де вокзал?' },
    ],
    comparison: {
      ru: 'В отличие от русского «Я студент» (без глагола), в английском «I student» — грубая ошибка. Обязательно говорите I am a student.',
      uk: 'На відміну від «Я студент», в англійській обов’язково потрібне am: I am a student.',
      en: 'Unlike Slavic languages that drop the present copula, English never omits am/is/are.',
    },
    exceptions: {
      ru: 'В коротких утвердительных ответах сокращать нельзя: Yes, I am. (НЕ Yes, I’m.)',
      uk: 'У коротких стверджувальних відповідях скорочення заборонені: Yes, I am.',
      en: 'Never contract short affirmative answers: say "Yes, I am." — not "Yes, I’m."',
    },
    commonMistakes: [
      { wrong: 'I have 20 years.', right: 'I am 20 years old.', note: { ru: 'Возраст всегда выражается через to be, а не have.', uk: 'Вік завжди виражається через to be.', en: 'Express age with "be", never "have".' } },
      { wrong: 'Yes, she’s.', right: 'Yes, she is.', note: { ru: 'Полная форма обязательна в конце короткого ответа.', uk: 'Повна форма обов’язкова в короткій відповіді.', en: 'Keep the full form in affirmative short replies.' } },
    ],
    exercises: [
      { id: 'ex-be-1', before: 'My brother and I', after: 'ready to start.', answer: 'are', options: ['am', 'is', 'are', 'be'], translation: { ru: 'Мы с братом готовы начать.', uk: 'Ми з братом готові почати.', en: 'My brother and I are ready.' }, explanation: { ru: 'My brother and I = we → are.', uk: 'My brother and I = we → are.', en: 'A compound subject equals "we", requiring "are".' } },
    ],
    quiz: [
      { id: 'qz-be-1', prompt: { ru: 'Выберите правильный короткий ответ на "Are they late?"', uk: 'Оберіть правильну відповідь на "Are they late?"', en: 'Pick the correct short answer to "Are they late?"' }, options: ['Yes, they’re.', 'Yes, they are.', 'Yes, they is.', 'Yes, are.'], correctIndex: 1, explanation: { ru: 'В коротком «Да»-ответе нельзя сокращать are.', uk: 'У короткій відповіді «Так» не скорочуємо are.', en: 'Do not contract affirmative short answers.' } },
    ],
  },
  {
    id: 'gram-a0-pronouns',
    cefr: 'A0',
    category: 'structure',
    title: { ru: 'Местоимения и притяжание', uk: 'Займенники та присвійність', en: 'Subject, Object & Possessive Pronouns' },
    explanation: {
      ru: 'Местоимения меняются по роли: подлежащее (I, he, she, we, they), дополнение (me, him, her, us, them) и притяжательное определение перед существительным (my, his, her, our, their).',
      uk: 'Займенники змінюються за роллю: підмет, додаток та присвійний прикметник перед іменником.',
      en: 'Pronouns change form by grammatical role: subject (before the verb), object (after verb/preposition), and possessive determiner (before a noun).',
    },
    formula: 'Subject (I/she) + Verb + Object (me/her) | Possessive (my/her) + Noun',
    affirmative: 'She calls me every evening. This is my bag.',
    negative: 'They do not know him yet.',
    question: 'Is this your phone or hers?',
    examples: [
      { en: 'Give it to us, please.', ru: 'Передайте это нам, пожалуйста.', uk: 'Передайте це нам, будь ласка.' },
      { en: 'These are our keys.', ru: 'Это наши ключи.', uk: 'Це наші ключі.' },
      { en: 'That blue jacket is hers.', ru: 'Та синяя куртка — её.', uk: 'Та синя куртка — її.' },
    ],
    comparison: {
      ru: 'my стоит ПЕРЕД существительным (my book), а mine заменяет само существительное (The book is mine).',
      uk: 'my стоїть ПЕРЕД іменником, а mine замінює іменник у кінці фрази.',
      en: 'Possessive determiners precede nouns (my book); possessive pronouns stand alone (It is mine).',
    },
    exceptions: {
      ru: 'its (его/её для неодушевлённых) пишется БЕЗ апострофа, а it’s = it is.',
      uk: 'its пишеться БЕЗ апострофа, тоді як it’s = it is.',
      en: '"its" shows possession (no apostrophe); "it’s" is always the contraction of "it is / it has".',
    },
    commonMistakes: [
      { wrong: 'The dog wagged it’s tail.', right: 'The dog wagged its tail.', note: { ru: 'Притяжательное its без апострофа.', uk: 'Присвійне its без апострофа.', en: 'Possessive "its" never takes an apostrophe.' } },
    ],
    exercises: [
      { id: 'ex-pr-1', before: 'This notebook belongs to', after: '.', answer: 'her', options: ['she', 'her', 'hers', 'she’s'], translation: { ru: 'Эта тетрадь принадлежит ей.', uk: 'Цей зошит належить їй.', en: 'This notebook belongs to her.' }, explanation: { ru: 'После предлога to ставим объектное местоимение her.', uk: 'Після прийменника to ставимо об’єктну форму her.', en: 'Prepositions always take object pronouns.' } },
    ],
    quiz: [
      { id: 'qz-pr-1', prompt: { ru: 'Выберите правильный вариант: «Это не мой зонт, а их».', uk: 'Оберіть правильний варіант: «Це не моя парасоля, а їхня».', en: 'Choose the natural sentence:' }, options: ['It is not my umbrella, it is their.', 'It is not my umbrella, it is theirs.', 'It is not mine umbrella, it is theirs.', 'It is not me umbrella, it is them.'], correctIndex: 1, explanation: { ru: 'Перед umbrella — my, самостоятельно без существительного — theirs.', uk: 'Перед іменником — my, самостійно — theirs.', en: 'Use my + noun, and standalone theirs.' } },
    ],
  },
  {
    id: 'gram-a0-questions',
    cefr: 'A0',
    category: 'syntax',
    title: { ru: 'Вопросы и порядок слов', uk: 'Питання та порядок слів', en: 'Question Word Order (Wh- & Yes/No)' },
    explanation: {
      ru: 'Английский вопрос строится по строгой схеме QUASM: (Question word) + Auxiliary + Subject + Main verb. Без интонационного «подъёма» вместо перестановки слов.',
      uk: 'Англійське питання будується за схемою: (Питальне слово) + Допоміжне дієслово + Підмет + Дієслово.',
      en: 'Follow the QUASM blueprint: Question word + Auxiliary + Subject + Main verb.',
    },
    formula: '(Wh-) + am/is/are/do/does/did + Subject + Verb?',
    affirmative: 'You live in Lviv.',
    negative: 'You do not live in Lviv.',
    question: 'Where do you live?',
    examples: [
      { en: 'How much is this ticket?', ru: 'Сколько стоит этот билет?', uk: 'Скільки коштує цей квиток?' },
      { en: 'What time does the lesson start?', ru: 'Во сколько начинается урок?', uk: 'О котрій починається урок?' },
      { en: 'Who is calling right now?', ru: 'Кто звонит прямо сейчас?', uk: 'Хто телефонує просто зараз?' },
    ],
    comparison: {
      ru: 'Вопрос к подлежащему с Who/What не требует do/does: Who lives here? (НЕ Who does live here?).',
      uk: 'Питання до підмета з Who/What не потребує do/does: Who lives here?',
      en: 'Subject questions with Who/What skip "do": "Who opened the door?"',
    },
    exceptions: {
      ru: 'Модальные глаголы (can, should, must) и глагол to be сами выходят перед подлежащим.',
      uk: 'Модальні дієслова й to be самі стають перед підметом.',
      en: 'Modals (can/should) and "be" invert directly without adding "do".',
    },
    commonMistakes: [
      { wrong: 'Where you are going?', right: 'Where are you going?', note: { ru: 'Вспомогательный are всегда перед подлежащим you.', uk: 'Допоміжне are завжди перед підметом.', en: 'Place the auxiliary before the subject.' } },
    ],
    exercises: [
      { id: 'ex-q-1', prompt: { ru: 'Выберите верный вопрос:', uk: 'Оберіть правильне питання:', en: 'Pick the correct question:' }, options: ['What she wants?', 'What does she wants?', 'What does she want?', 'What wants she?'], correctIndex: 2, explanation: { ru: 'После does основной глагол теряет окончание -s.', uk: 'Після does основне дієслово без -s.', en: 'After "does", revert to the bare verb "want".' } },
    ],
    quiz: [
      { id: 'qz-q-1', prompt: { ru: 'Как спросить «Кто написал это письмо?»', uk: 'Як спитати «Хто написав цей лист?»', en: 'How do you ask about the subject?' }, options: ['Who did write this letter?', 'Who wrote this letter?', 'Who was write this letter?', 'Who write this letter?'], correctIndex: 1, explanation: { ru: 'Это вопрос к подлежащему — do/did не нужен.', uk: 'Питання до підмета — did не потрібен.', en: 'Subject questions omit the auxiliary "did".' } },
    ],
  },
  {
    id: 'gram-a1-present-simple',
    cefr: 'A1',
    category: 'tenses',
    title: { ru: 'Present Simple (привычки и факты)', uk: 'Present Simple (звички та факти)', en: 'Present Simple: Routines & Facts' },
    explanation: {
      ru: 'Present Simple описывает регулярные действия, привычки, расписания и общеизвестные факты. В 3-м лице единственного числа (he/she/it) глагол получает окончание -s/-es.',
      uk: 'Present Simple описує регулярні дії, звички, розклади й факти. У 3-й особі однини (he/she/it) додається -s/-es.',
      en: 'Use Present Simple for habits, universal truths, and fixed timetables. Add -s/-es after he, she, and it.',
    },
    formula: 'S + V1(-s/-es) | do/does + not + V1 | Do/Does + S + V1?',
    affirmative: 'He studies English every morning.',
    negative: 'He does not (doesn’t) drink coffee at night.',
    question: 'Does he work from home?',
    examples: [
      { en: 'Water boils at 100 degrees Celsius.', ru: 'Вода кипит при 100 градусах.', uk: 'Вода кипить при 100 градусах.' },
      { en: 'The train leaves at 08:15 sharp.', ru: 'Поезд отправляется ровно в 08:15.', uk: 'Поїзд вирушає рівно о 08:15.' },
      { en: 'She is always punctual.', ru: 'Она всегда пунктуальна.', uk: 'Вона завжди пунктуальна.' },
    ],
    comparison: {
      ru: 'Present Simple — привычка (I work here); Present Continuous — прямо сейчас (I am working on a call right now).',
      uk: 'Present Simple — звичка; Present Continuous — дія просто зараз.',
      en: 'Simple = permanent habits; Continuous = temporary actions in progress now.',
    },
    exceptions: {
      ru: 'Глаголы с -s/-sh/-ch/-x/-o берут -es (watches, goes); согласная + y → -ies (studies).',
      uk: 'Дієслова на -s/-sh/-ch/-x/-o беруть -es; приголосна + y → -ies.',
      en: 'Verbs ending in -s/-sh/-ch/-x/-o take -es; consonant + y becomes -ies.',
    },
    commonMistakes: [
      { wrong: 'Always she wakes up early.', right: 'She always wakes up early.', note: { ru: 'Наречие частоты ставится после подлежащего и до глагола.', uk: 'Прислівник частоти ставиться перед основним дієсловом.', en: 'Put frequency adverbs before main verbs, after "be".' } },
    ],
    exercises: [
      { id: 'ex-ps-1', before: 'Anna usually', after: 'her homework before dinner.', answer: 'finishes', options: ['finish', 'finishes', 'finishs', 'is finish'], translation: { ru: 'Анна обычно заканчивает уроки до ужина.', uk: 'Анна зазвичай завершує уроки до вечері.', en: 'Anna usually finishes homework before dinner.' }, explanation: { ru: 'После -sh в 3-м лице пишем -es: finishes.', uk: 'Після -sh додаємо -es.', en: 'Verbs ending in -sh take -es in third-person singular.' } },
    ],
    quiz: [
      { id: 'qz-ps-1', prompt: { ru: 'Где правильно стоит слово always?', uk: 'Де правильно стоїть always?', en: 'Which sentence places "always" correctly?' }, options: ['He always is friendly.', 'He is always friendly.', 'Always he is friendly.', 'He is friendly always.'], correctIndex: 1, explanation: { ru: 'После глагола to be наречие всегда идёт следом: is always.', uk: 'Після to be прислівник стоїть одразу за ним.', en: 'Frequency adverbs come AFTER am/is/are.' } },
    ],
  },
  {
    id: 'gram-a1-articles',
    cefr: 'A1',
    category: 'structure',
    title: { ru: 'Артикли a / an / the / zero', uk: 'Артиклі a / an / the / zero', en: 'Articles: a, an, the, and Zero' },
    explanation: {
      ru: 'a/an используем с исчисляемым существительным в ед. числе, упомянутым впервые. Выбор зависит от ЗВУКА (an hour, a university). Артикль the обозначает конкретный предмет, известный собеседникам.',
      uk: 'a/an ставимо перед злічуваним іменником в однині при першій згадці (за звуком). the позначає конкретний об’єкт.',
      en: 'Use a/an for a first-mention singular countable noun (by sound: an hour, a university). Use "the" when both speakers know which one.',
    },
    formula: 'a + consonant sound | an + vowel sound | the + specific/unique | Ø + plural general',
    affirmative: 'I saw a dog. The dog was friendly.',
    negative: 'She does not like Ø cold weather.',
    question: 'Do you have an umbrella?',
    examples: [
      { en: 'He is an honest engineer.', ru: 'Он честный инженер.', uk: 'Він чесний інженер.' },
      { en: 'Please close the door behind you.', ru: 'Закройте, пожалуйста, дверь.', uk: 'Зачиніть, будь ласка, двері.' },
      { en: 'Music helps people relax.', ru: 'Музыка помогает расслабиться.', uk: 'Музика допомагає розслабитися.' },
    ],
    comparison: {
      ru: 'I bought a book (какую-то новую). I bought the book you recommended (ту самую конкретную).',
      uk: 'a book — будь-яка; the book — та сама конкретна книга.',
      en: '"a" introduces new information; "the" points back to shared or unique context.',
    },
    exceptions: {
      ru: 'Без артикля: названия большинства стран (Ukraine, France), городов, языков и приёмов пищи (have breakfast). Исключения: the UK, the USA, the Netherlands.',
      uk: 'Без артикля: більшість країн, міст, мов і прийомів їжі. Винятки: the UK, the USA.',
      en: 'Omit articles before most countries, languages, and meals; keep "the" for plural/kingdom names like the UK or the USA.',
    },
    commonMistakes: [
      { wrong: 'She is teacher.', right: 'She is a teacher.', note: { ru: 'Перед профессией в ед. числе артикль обязателен.', uk: 'Перед професією в однині артикль обов’язковий.', en: 'Always use a/an before singular job titles.' } },
    ],
    exercises: [
      { id: 'ex-art-1', before: 'We waited for', after: 'hour at the station.', answer: 'an', options: ['a', 'an', 'the', '—'], translation: { ru: 'Мы прождали час на вокзале.', uk: 'Ми чекали годину на вокзалі.', en: 'We waited for an hour.' }, explanation: { ru: 'h в слове hour немая → первый звук гласный /aʊə/ → an.', uk: 'h не читається → голосний звук → an.', en: '"hour" starts with a vowel sound, so use "an".' } },
    ],
    quiz: [
      { id: 'qz-art-1', prompt: { ru: 'Выберите правильный артикль: "I studied at ___ university in London."', uk: 'Оберіть артикль: "I studied at ___ university in London."', en: 'Pick the right article:' }, options: ['a', 'an', 'the', '—'], correctIndex: 0, explanation: { ru: 'university начинается с согласного звука /j/ → a university.', uk: 'university починається з /j/ → a.', en: '"university" begins with consonant sound /j/, so use "a".' } },
    ],
  },
  {
    id: 'gram-a1-there-is',
    cefr: 'A1',
    category: 'structure',
    title: { ru: 'Конструкция There is / There are', uk: 'Конструкція There is / There are', en: 'There is vs There are' },
    explanation: {
      ru: 'Используйте There is / There are, чтобы сказать, что что-то находится в определённом месте. Перевод часто начинается с конца: «На столе лежит книга».',
      uk: 'There is / There are описує наявність предмета в певному місці.',
      en: 'Introduce the existence or location of objects with There is (singular/uncountable) and There are (plural).',
    },
    formula: 'There is + singular/uncountable | There are + plural noun',
    affirmative: 'There is a quiet café near my flat.',
    negative: 'There aren’t any seats left.',
    question: 'Is there Wi-Fi here?',
    examples: [
      { en: 'There is milk in the fridge.', ru: 'В холодильнике есть молоко.', uk: 'У холодильнику є молоко.' },
      { en: 'There are two parks in our district.', ru: 'В нашем районе два парка.', uk: 'У нашому районі два парки.' },
    ],
    comparison: {
      ru: 'There is a cat = «там есть кот» (новое). It is a cat = «это кот» (идентификация).',
      uk: 'There is — наявність нового предмета; It is — назва вже згаданого.',
      en: '"There is" asserts existence; "It is" identifies a known thing.',
    },
    exceptions: {
      ru: 'При перечислении глагол часто согласуется с первым словом: There is a lamp and two books on the desk.',
      uk: 'При переліку дієслово узгоджується з першим словом.',
      en: 'In lists, informal English matches "be" to the very first noun.',
    },
    commonMistakes: [
      { wrong: 'Have a lot of people in the room.', right: 'There are a lot of people in the room.', note: { ru: 'В значении «имеется / находится» используйте There is/are, а не Have.', uk: 'Для наявності вживайте There are, а не Have.', en: 'Never use bare "have" to express existence.' } },
    ],
    exercises: [
      { id: 'ex-th-1', before: 'There', after: 'three important emails waiting for you.', answer: 'are', options: ['is', 'are', 'be', 'have'], translation: { ru: 'Тебя ждут три важных письма.', uk: 'Тебе чекають три важливі листи.', en: 'Three emails are waiting.' }, explanation: { ru: 'three emails — множественное число → are.', uk: 'Множина → are.', en: 'Plural subject requires "are".' } },
    ],
    quiz: [
      { id: 'qz-th-1', prompt: { ru: 'Выберите грамматически точную фразу:', uk: 'Оберіть граматично точну фразу:', en: 'Select the accurate sentence:' }, options: ['There are much traffic today.', 'There is a lot of traffic today.', 'Have heavy traffic today.', 'There are many traffic today.'], correctIndex: 1, explanation: { ru: 'traffic неисчисляемое → There is a lot of traffic.', uk: 'traffic незлічуване → There is.', en: 'Uncountable "traffic" takes "There is".' } },
    ],
  },
  {
    id: 'gram-a1-plurals',
    cefr: 'A1',
    category: 'structure',
    title: { ru: 'Множественное число и исчисляемость', uk: 'Множина та злічуваність', en: 'Plurals, Some/Any & Uncountables' },
    explanation: {
      ru: 'Большинство существительных образует множественное число через -s/-es. Неисчисляемые слова (advice, information, luggage, news, money) всегда согласуются с глаголом в ед. числе и не имеют формы -s.',
      uk: 'Незлічувані слова (advice, information, luggage, news, money) завжди в однині без -s.',
      en: 'Uncountable nouns like advice, information, luggage, news, and furniture never take -s and always use singular verbs.',
    },
    formula: 'some (affirmative/offers) | any (questions/negatives) | many + plural | much + uncountable',
    affirmative: 'I need some advice about this trip.',
    negative: 'We do not have much luggage.',
    question: 'Do you have any questions?',
    examples: [
      { en: 'The news is surprisingly good.', ru: 'Новости на удивление хорошие.', uk: 'Новини на диво гарні.' },
      { en: 'How many children live here?', ru: 'Сколько детей здесь живёт?', uk: 'Скільки дітей тут живе?' },
    ],
    comparison: {
      ru: 'В русском «советы / новости» бывают во множественном, а в английском advice и news — строго единственное число.',
      uk: 'У нас «новини» — множина, в англійській news — однина.',
      en: 'Watch out for "a piece of advice" or "two items of luggage" instead of pluralising them.',
    },
    exceptions: {
      ru: 'Особые формы: man → men, woman → women, child → children, person → people, tooth → teeth, foot → feet.',
      uk: 'Особливі форми: child → children, person → people, tooth → teeth.',
      en: 'Irregular plurals skip -s: men, women, children, people, teeth, feet, mice.',
    },
    commonMistakes: [
      { wrong: 'She gave me many good advices.', right: 'She gave me a lot of good advice.', note: { ru: 'advice — неисчисляемое: без many и без -s.', uk: 'advice — незлічуване: без -s.', en: '"advice" is uncountable; use "pieces of advice".' } },
    ],
    exercises: [
      { id: 'ex-pl-1', prompt: { ru: 'Выберите верную фразу:', uk: 'Оберіть вірну фразу:', en: 'Pick the correct option:' }, options: ['This information are useful.', 'These informations are useful.', 'This information is useful.', 'An information is useful.'], correctIndex: 2, explanation: { ru: 'information всегда в ед. числе без артикля a.', uk: 'information завжди в однині без a.', en: '"information" is uncountable and singular.' } },
    ],
    quiz: [
      { id: 'qz-pl-1', prompt: { ru: 'Как перевести «Сколько у тебя багажа?»', uk: 'Як перекласти «Скільки в тебе багажу?»', en: 'Choose the right question:' }, options: ['How many luggages do you have?', 'How much luggage do you have?', 'How many luggage have you?', 'How much luggages you have?'], correctIndex: 1, explanation: { ru: 'luggage — неисчисляемое → How much luggage.', uk: 'luggage — незлічуване → How much.', en: 'Use "How much" with uncountable nouns.' } },
    ],
  },
  {
    id: 'gram-a1-prepositions',
    cefr: 'A1',
    category: 'structure',
    title: { ru: 'Предлоги времени и места (in / on / at)', uk: 'Прийменники часу й місця (in / on / at)', en: 'Prepositions: in, on, at' },
    explanation: {
      ru: 'Пирамида точности: IN — широкие рамки (месяцы, годы, страны, закрытые пространства); ON — средняя точность (дни, даты, поверхности, улицы); AT — точечные моменты (время, адрес, конкретная точка).',
      uk: 'IN — широкі рамки (місяці, роки, країни); ON — дні, дати, поверхні; AT — точний час і конкретна точка.',
      en: 'Think zoom level: IN = big enclosures (years, months, cities); ON = days, dates, surfaces; AT = exact clock times and specific points.',
    },
    formula: 'AT 09:00 / at night | ON Monday / on 5 May | IN July / in 2026 / in Kyiv',
    affirmative: 'The workshop starts at 10 a.m. on Tuesday in June.',
    negative: 'We do not meet on weekends.',
    question: 'Will you be at the office on Friday?',
    examples: [
      { en: 'My keys are on the kitchen table.', ru: 'Мои ключи на кухонном столе.', uk: 'Мої ключі на кухонному столі.' },
      { en: 'She arrives at the airport at midnight.', ru: 'Она прилетает в аэропорт в полночь.', uk: 'Вона прилітає опівночі.' },
    ],
    comparison: {
      ru: 'Без предлога перед next, last, every, this: I saw him last Friday (НЕ on last Friday).',
      uk: 'Без прийменника перед next, last, every, this.',
      en: 'Drop in/on/at directly before this, last, next, or every.',
    },
    exceptions: {
      ru: 'in the morning / in the afternoon / in the evening, но AT night!',
      uk: 'in the morning, але AT night!',
      en: 'Say "in the morning/evening", but "at night".',
    },
    commonMistakes: [
      { wrong: 'See you in Monday.', right: 'See you on Monday.', note: { ru: 'С днями недели всегда используется ON.', uk: 'З днями тижня завжди ON.', en: 'Always pair days of the week with "on".' } },
    ],
    exercises: [
      { id: 'ex-prep-1', before: 'The exam takes place', after: '14th May.', answer: 'on', options: ['in', 'on', 'at', 'by'], translation: { ru: 'Экзамен пройдёт 14 мая.', uk: 'Іспит відбудеться 14 травня.', en: 'The exam takes place on 14th May.' }, explanation: { ru: 'С конкретной датой — предлог on.', uk: 'Із конкретною датою — on.', en: 'Specific calendar dates use "on".' } },
    ],
    quiz: [
      { id: 'qz-prep-1', prompt: { ru: 'Выберите неверный вариант:', uk: 'Оберіть неправильний варіант:', en: 'Which phrase is incorrect?' }, options: ['at noon', 'in the evening', 'on last Sunday', 'in 2027'], correctIndex: 2, explanation: { ru: 'Перед last предлог не ставится: last Sunday.', uk: 'Перед last прийменник не ставиться.', en: 'Omit "on" before "last Sunday".' } },
    ],
  },
  {
    id: 'gram-a2-past-simple',
    cefr: 'A2',
    category: 'tenses',
    title: { ru: 'Past Simple (завершённое прошлое)', uk: 'Past Simple (завершене минуле)', en: 'Past Simple: Finished Events' },
    explanation: {
      ru: 'Past Simple описывает завершённые действия в конкретный момент прошлого (yesterday, last week, in 2020, two days ago). В утверждении используем V2 (-ed или неправильная форма), а в вопросе и отрицании did/didn’t + V1.',
      uk: 'Past Simple описує завершені дії в конкретний момент минулого. У питанні й запереченні — did/didn’t + V1.',
      en: 'Use Past Simple for completed actions anchored in finished past time. After did/didn’t, always return to the base verb (V1).',
    },
    formula: 'S + V2 | S + didn’t + V1 | Did + S + V1?',
    affirmative: 'We reached the airport early.',
    negative: 'She didn’t lose her luggage.',
    question: 'Did you book the hotel online?',
    examples: [
      { en: 'They bought tickets three weeks ago.', ru: 'Они купили билеты три недели назад.', uk: 'Вони купили квитки три тижні тому.' },
      { en: 'Where did you grow up?', ru: 'Где ты вырос?', uk: 'Де ти виріс?' },
    ],
    comparison: {
      ru: 'Past Simple — когда есть завершённая дата (in 2022). Present Perfect — важен опыт или результат сейчас (I have visited Rome twice).',
      uk: 'Past Simple — точна дата в минулому; Present Perfect — досвід і результат зараз.',
      en: 'Specific past timestamp → Past Simple; unanchored experience → Present Perfect.',
    },
    exceptions: {
      ru: 'Глагол to be имеет формы was/were и не использует did: Were you ready?',
      uk: 'Дієслово to be має форми was/were і не потребує did.',
      en: '"be" uses was/were directly without "did": "Was it expensive?"',
    },
    commonMistakes: [
      { wrong: 'Did you went to the cinema?', right: 'Did you go to the cinema?', note: { ru: 'did уже забрал прошлое время — возвращайте V1 (go).', uk: 'did уже несе минулий час — ставте V1.', en: 'Never double-mark past tense after "did".' } },
    ],
    exercises: [
      { id: 'ex-past-1', before: 'I didn’t', after: 'my passport at home.', answer: 'leave', options: ['left', 'leave', 'leaved', 'leaving'], translation: { ru: 'Я не оставлял паспорт дома.', uk: 'Я не залишав паспорт удома.', en: 'I didn’t leave my passport at home.' }, explanation: { ru: 'После didn’t всегда идёт базовая форма leave.', uk: 'Після didn’t — базова форма leave.', en: 'Base verb "leave" follows "didn’t".' } },
    ],
    quiz: [
      { id: 'qz-past-1', prompt: { ru: 'Окончание -ed читается как /ɪd/ в слове:', uk: 'Закінчення -ed читається як /ɪd/ у слові:', en: 'Where is -ed pronounced /ɪd/?' }, options: ['worked', 'played', 'decided', 'stopped'], correctIndex: 2, explanation: { ru: 'После звуков /t/ и /d/ окончание -ed образует слог /ɪd/.', uk: 'Після /t/ і /d/ — /ɪd/.', en: 'Add the extra /ɪd/ syllable only after /t/ or /d/.' } },
    ],
  },
  {
    id: 'gram-a2-continuous',
    cefr: 'A2',
    category: 'tenses',
    title: { ru: 'Present Continuous и глаголы состояния', uk: 'Present Continuous і дієслова стану', en: 'Present Continuous & Stative Verbs' },
    explanation: {
      ru: 'Present Continuous выражает действие прямо сейчас, временную ситуацию или точную личную договорённость на будущее (We are meeting at 6). Глаголы состояния (know, believe, want, prefer, seem) обычно не употребляются в -ing.',
      uk: 'Present Continuous описує дію зараз, тимчасову ситуацію або точну домовленість. Дієслова стану зазвичай без -ing.',
      en: 'Use am/is/are + V-ing for ongoing actions, temporary trends, and fixed future arrangements. Avoid -ing with stative verbs.',
    },
    formula: 'S + am/is/are + V-ing | isn’t / aren’t + V-ing',
    affirmative: 'I am staying with a friend this week.',
    negative: 'He isn’t working today.',
    question: 'Are you flying to Berlin tomorrow?',
    examples: [
      { en: 'She knows the answer now.', ru: 'Теперь она знает ответ.', uk: 'Тепер вона знає відповідь.' },
      { en: 'Prices are rising steadily.', ru: 'Цены постепенно растут.', uk: 'Ціни поступово зростають.' },
    ],
    comparison: {
      ru: 'think (мнение) — без -ing: I think so. think (процесс размышления) — можно: I am thinking about moving.',
      uk: 'think (думка) — без -ing; think (обдумування) — можна з -ing.',
      en: 'Some verbs shift meaning: "have a car" (state) vs "having lunch" (action).',
    },
    exceptions: {
      ru: 'Написание: run → running (удвоение CVC), make → making (убираем -e).',
      uk: 'run → running, make → making.',
      en: 'Double single final consonant in stressed CVC (plan → planning); drop silent -e (write → writing).',
    },
    commonMistakes: [
      { wrong: 'I am knowing him for years.', right: 'I have known him for years.', note: { ru: 'know — глагол состояния, с длительностью нужен Present Perfect.', uk: 'know — дієслово стану.', en: '"know" is stative and never takes -ing.' } },
    ],
    exercises: [
      { id: 'ex-pc-1', prompt: { ru: 'Какое предложение верно?', uk: 'Яке речення правильне?', en: 'Select the natural sentence:' }, options: ['I am wanting a tea.', 'I want a tea right now.', 'I am knowing the truth.', 'She is believing you.'], correctIndex: 1, explanation: { ru: 'want — глагол состояния, используем Simple даже со словом right now.', uk: 'want — дієслово стану.', en: 'Stative verbs stay simple even with "right now".' } },
    ],
    quiz: [
      { id: 'qz-pc-1', prompt: { ru: 'Какая форма точнее для подтверждённого билета на завтра?', uk: 'Яка форма точніша для купленого квитка на завтра?', en: 'Which works best for a booked arrangement?' }, options: ['We fly yesterday.', 'We are flying at 7 a.m. tomorrow.', 'We are know the time.', 'We flies tomorrow.'], correctIndex: 1, explanation: { ru: 'Личная договорённость с временем → Present Continuous.', uk: 'Підтверджена домовленість → Present Continuous.', en: 'Confirmed arrangements naturally take Present Continuous.' } },
    ],
  },
  {
    id: 'gram-a2-future',
    cefr: 'A2',
    category: 'tenses',
    title: { ru: 'Способы выразить будущее (will / going to)', uk: 'Майбутній час (will / going to)', en: 'Future Forms: Will vs Be Going To' },
    explanation: {
      ru: 'will выбирают для мгновенных решений, обещаний и предположений без прямых улик. be going to — для заранее продуманных планов и прогнозов по видимым признакам (Look at those clouds — it’s going to rain!).',
      uk: 'will — спонтанні рішення й обіцянки. be going to — наміри та прогнози з очевидними ознаками.',
      en: 'Use "will" for spontaneous decisions and promises; "be going to" for prior intentions and evidence-based predictions.',
    },
    formula: 'will + V1 | am/is/are going to + V1',
    affirmative: 'I’ll help you carry that. / I am going to start a course.',
    negative: 'It won’t take long. / We aren’t going to skip it.',
    question: 'Are you going to join us tonight?',
    examples: [
      { en: 'The phone is ringing—I’ll answer it.', ru: 'Звонит телефон — я отвечу.', uk: 'Дзвонить телефон — я відповім.' },
      { en: 'Look at the dark clouds—it is going to rain.', ru: 'Посмотри на тучи — сейчас пойдёт дождь.', uk: 'Подивись на хмари — зараз піде дощ.' },
    ],
    comparison: {
      ru: 'Намерение (going to) vs купленный билет/точное время с человеком (Present Continuous: I am seeing Dr. Lee at 3).',
      uk: 'Намір — going to; точна домовленість — Present Continuous.',
      en: 'Use going to for plans; Present Continuous when time and people are confirmed.',
    },
    exceptions: {
      ru: 'После when, if, as soon as, before, until ставим Present Simple вместо will: Call me when you arrive.',
      uk: 'Після when, if, before, until ставимо Present Simple замість will.',
      en: 'In future time clauses (when/if/until), use Present Simple—never "will".',
    },
    commonMistakes: [
      { wrong: 'I will call you when I will get home.', right: 'I will call you when I get home.', note: { ru: 'В придаточной части после when будущее не дублируется.', uk: 'Після when не ставимо will.', en: 'Drop "will" inside the "when" time clause.' } },
    ],
    exercises: [
      { id: 'ex-fut-1', prompt: { ru: '«Тяжёлая сумка? Я помогу тебе!» — спонтанное решение:', uk: 'Спонтанне рішення «Я допоможу!»:', en: 'Instant offer to help:' }, options: ['I am going to help you.', 'I’ll help you.', 'I help you tomorrow.', 'I am help you.'], correctIndex: 1, explanation: { ru: 'Решение в момент речи → will (I’ll).', uk: 'Рішення в момент мовлення → will.', en: 'Spontaneous offers always use "will".' } },
    ],
    quiz: [
      { id: 'qz-fut-1', prompt: { ru: 'Обещание после "as soon as":', uk: 'Оберіть вірну форму після "as soon as":', en: 'Choose the accurate form:' }, options: ['We start as soon as he will arrive.', 'We will start as soon as he arrives.', 'We will start as soon as he will arrive.', 'We starting as soon as he arrives.'], correctIndex: 1, explanation: { ru: 'После as soon as ставим Present Simple (arrives).', uk: 'Після as soon as — Present Simple.', en: 'Use Present Simple after "as soon as".' } },
    ],
  },
  {
    id: 'gram-a2-modals',
    cefr: 'A2',
    category: 'modals',
    title: { ru: 'Модальные глаголы (can / should / must / have to)', uk: 'Модальні дієслова (can / should / must / have to)', en: 'Core Modals & Obligation' },
    explanation: {
      ru: 'Модальные глаголы передают способность (can), совет (should), внутреннюю необходимость (must) и внешнее правило (have to). После can/should/must НЕ ставится to и НЕ добавляется -s.',
      uk: 'Модальні дієслова виражають вміння, пораду й обов’язок. Після них не ставиться to.',
      en: 'Modals add attitude (ability, advice, obligation) directly before the bare verb with no "to" and no third-person -s.',
    },
    formula: 'S + modal + V1 | S + don’t have to + V1 (optional) | S + mustn’t + V1 (forbidden)',
    affirmative: 'You should keep the receipt.',
    negative: 'You don’t have to reply tonight. / You mustn’t park here.',
    question: 'Should I take an umbrella?',
    examples: [
      { en: 'We must meet Friday’s deadline.', ru: 'Мы обязаны успеть к дедлайну в пятницу.', uk: 'Ми зобов’язані встигнути до п’ятниці.' },
      { en: 'Could you speak more slowly, please?', ru: 'Не могли бы вы говорить медленнее?', uk: 'Чи не могли б ви говорити повільніше?' },
    ],
    comparison: {
      ru: 'don’t have to = «не обязательно» (можно, но не нужно); mustn’t = «строго запрещено».',
      uk: 'don’t have to = не обов’язково; mustn’t = суворо заборонено.',
      en: '"don’t have to" removes obligation; "mustn’t" enforces a strict ban.',
    },
    exceptions: {
      ru: 'have to изменяется по временам (had to в прошлом, will have to в будущем), в отличие от must.',
      uk: 'have to має минулу форму had to і майбутню will have to.',
      en: 'Use "had to" and "will have to" because "must" lacks past and future forms.',
    },
    commonMistakes: [
      { wrong: 'You should to drink more water.', right: 'You should drink more water.', note: { ru: 'После should частица to не нужна.', uk: 'Після should частка to зайва.', en: 'Never put "to" after should, must, or can.' } },
    ],
    exercises: [
      { id: 'ex-mod-1', before: 'Admission is free, so you', after: 'pay anything.', answer: 'don’t have to', options: ['mustn’t', 'don’t have to', 'shouldn’t to', 'can’t'], translation: { ru: 'Вход бесплатный, платить не нужно.', uk: 'Вхід безкоштовний, платити не потрібно.', en: 'You do not need to pay.' }, explanation: { ru: 'Отсутствие обязанности = don’t have to.', uk: 'Не обов’язково = don’t have to.', en: 'Absence of necessity takes "don’t have to".' } },
    ],
    quiz: [
      { id: 'qz-mod-1', prompt: { ru: 'Что значит "You mustn’t touch the exhibits"?', uk: 'Що означає "You mustn’t touch the exhibits"?', en: 'What does "mustn’t" mean here?' }, options: ['It is optional.', 'It is strictly forbidden.', 'It is recommended.', 'It was unnecessary.'], correctIndex: 1, explanation: { ru: 'mustn’t выражает строгий запрет.', uk: 'mustn’t = сувора заборона.', en: '"mustn’t" always signals prohibition.' } },
    ],
  },
  {
    id: 'gram-a2-comparatives',
    cefr: 'A2',
    category: 'structure',
    title: { ru: 'Степени сравнения прилагательных', uk: 'Ступені порівняння прикметників', en: 'Comparatives & Superlatives' },
    explanation: {
      ru: 'Короткие прилагательные (1 слог) берут -er / the -est (fast → faster → the fastest). Длинные (2+ слогов) — more / the most (efficient → more efficient → the most efficient).',
      uk: 'Короткі прикметники беруть -er / the -est; довгі — more / the most.',
      en: 'Add -er / the -est to short adjectives and use more / the most with longer adjectives.',
    },
    formula: 'adj-er / more adj + than | the adj-est / the most adj | as + adj + as',
    affirmative: 'The train is faster than the bus.',
    negative: 'This hotel isn’t as quiet as the last one.',
    question: 'Which city is the most convenient for remote work?',
    examples: [
      { en: 'Her explanation was far clearer.', ru: 'Её объяснение было намного яснее.', uk: 'Її пояснення було значно яснішим.' },
      { en: 'That was the best decision we made.', ru: 'Это было лучшее наше решение.', uk: 'Це було наше найкраще рішення.' },
    ],
    comparison: {
      ru: 'Двойное сравнение (more faster, more better) — грубая ошибка. Усилить можно словами much / far / a bit.',
      uk: 'Подвійне порівняння (more better) — помилка. Підсилюйте через much / far.',
      en: 'Strengthen comparatives with "much", "far", or "slightly"—never "more faster".',
    },
    exceptions: {
      ru: 'good → better → the best; bad → worse → the worst; far → farther/further → the furthest.',
      uk: 'good → better → best; bad → worse → worst.',
      en: 'Memorize irregular sets: good/better/best, bad/worse/worst, far/further/furthest.',
    },
    commonMistakes: [
      { wrong: 'This route is more cheaper.', right: 'This route is much cheaper.', note: { ru: 'Нельзя одновременно ставить more и -er.', uk: 'Не поєднуйте more та -er.', en: 'Never combine "more" with an -er ending.' } },
    ],
    exercises: [
      { id: 'ex-cmp-1', before: 'Today is', after: 'than yesterday.', answer: 'worse', options: ['badder', 'more bad', 'worse', 'worst'], translation: { ru: 'Сегодня хуже, чем вчера.', uk: 'Сьогодні гірше, ніж учора.', en: 'Today is worse than yesterday.' }, explanation: { ru: 'bad — исключение: worse.', uk: 'bad — виняток: worse.', en: 'The comparative of "bad" is "worse".' } },
    ],
    quiz: [
      { id: 'qz-cmp-1', prompt: { ru: 'Выберите точное сравнение:', uk: 'Оберіть точне порівняння:', en: 'Pick the correct comparison:' }, options: ['My bag is as heavy than yours.', 'My bag is as heavy as yours.', 'My bag is so heavy as yours.', 'My bag is the most heaviest.'], correctIndex: 1, explanation: { ru: 'Равенство выражается парой as ... as.', uk: 'Рівність: as ... as.', en: 'Equal comparisons always pair "as ... as".' } },
    ],
  },
  {
    id: 'gram-b1-present-perfect',
    cefr: 'B1',
    category: 'tenses',
    title: { ru: 'Present Perfect vs Past Simple', uk: 'Present Perfect vs Past Simple', en: 'Present Perfect vs Past Simple' },
    explanation: {
      ru: 'Present Perfect связывает прошлое с настоящим: жизненный опыт (ever/never), недавний результат (just/already/yet) или действие, которое длится до сих пор (for/since). Как только назван закрытый отрезок (yesterday, in 2022), нужен Past Simple.',
      uk: 'Present Perfect поєднує минуле з теперішнім (досвід, результат, тривалість до зараз). Закрита дата в минулому вимагає Past Simple.',
      en: 'Present Perfect links past events to the present (experience, result, unfinished duration). Closed time stamps require Past Simple.',
    },
    formula: 'S + have/has + V3 | for + duration | since + starting point',
    affirmative: 'She has worked here for five years.',
    negative: 'I haven’t seen that film yet.',
    question: 'Have you ever negotiated a contract?',
    examples: [
      { en: 'He has just finished the draft.', ru: 'Он только что закончил черновик.', uk: 'Він щойно закінчив чернетку.' },
      { en: 'We met in Warsaw in 2021.', ru: 'Мы встретились в Варшаве в 2021 году.', uk: 'Ми зустрілися у Варшаві у 2021 році.' },
    ],
    comparison: {
      ru: 'for = сколько времени (for three weeks); since = с какого момента (since Monday, since 2019).',
      uk: 'for — тривалість; since — точка початку.',
      en: '"for" measures duration; "since" anchors the starting moment.',
    },
    exceptions: {
      ru: 'has been to = съездил и вернулся; has gone to = уехал и ещё там.',
      uk: 'been to — побував і повернувся; gone to — поїхав і ще там.',
      en: '"been to" implies returning; "gone to" means still away.',
    },
    commonMistakes: [
      { wrong: 'I have moved here last summer.', right: 'I moved here last summer.', note: { ru: 'last summer — закрытое прошлое → Past Simple.', uk: 'last summer → Past Simple.', en: 'Finished markers like "last summer" take Past Simple.' } },
    ],
    exercises: [
      { id: 'ex-pp-1', before: 'They have lived in Lisbon', after: '2020.', answer: 'since', options: ['for', 'since', 'ago', 'from'], translation: { ru: 'Они живут в Лиссабоне с 2020 года.', uk: 'Вони живуть у Лісабоні з 2020 року.', en: 'They have lived in Lisbon since 2020.' }, explanation: { ru: '2020 — точка отсчёта → since.', uk: '2020 — точка початку → since.', en: 'A starting year pairs with "since".' } },
    ],
    quiz: [
      { id: 'qz-pp-1', prompt: { ru: 'Где Present Perfect обязателен?', uk: 'Де Present Perfect правильний?', en: 'Select the grammatically sound sentence:' }, options: ['She has graduated in 2019.', 'She has gained massive experience since 2019.', 'Did you ever been to Rome?', 'I live here since three years.'], correctIndex: 1, explanation: { ru: 'since 2019 связывает прошлое с настоящим.', uk: 'since 2019 → Present Perfect.', en: '"since 2019" demands Present Perfect.' } },
    ],
  },
  {
    id: 'gram-b1-past-continuous',
    cefr: 'B1',
    category: 'tenses',
    title: { ru: 'Past Continuous и used to', uk: 'Past Continuous і used to', en: 'Narrative Past: Continuous & Used To' },
    explanation: {
      ru: 'Past Continuous (was/were + V-ing) рисует фон истории или процесс, прерванный коротким действием (Past Simple). Конструкция used to описывает прошлые привычки и состояния, которых больше нет.',
      uk: 'Past Continuous створює фон події, а used to описує колишні звички.',
      en: 'Past Continuous sets the background scene interrupted by Past Simple; "used to" captures discontinued past habits.',
    },
    formula: 'was/were + V-ing ... when + V2 | used to + V1',
    affirmative: 'I was walking home when it started raining.',
    negative: 'She didn’t use to enjoy public speaking.',
    question: 'What were you doing at 8 p.m. yesterday?',
    examples: [
      { en: 'While he was cooking, I set the table.', ru: 'Пока он готовил, я накрывал на стол.', uk: 'Поки він готував, я накривав на стіл.' },
      { en: 'We used to spend summers by the sea.', ru: 'Раньше мы проводили лето у моря.', uk: 'Раніше ми проводили літо біля моря.' },
    ],
    comparison: {
      ru: 'used to = привычка или состояние в прошлом; be used to + -ing = «привык к чему-то» сейчас.',
      uk: 'used to — минула звичка; be used to + -ing — звик зараз.',
      en: '"used to work" = former habit; "am used to working" = currently accustomed.',
    },
    exceptions: {
      ru: 'После did/didn’t пишем use to (без -d!).',
      uk: 'Після did/didn’t пишемо use to без -d.',
      en: 'Drop the -d in questions and negatives: "Did you use to...?"',
    },
    commonMistakes: [
      { wrong: 'I didn’t used to drive.', right: 'I didn’t use to drive.', note: { ru: 'После didn’t возвращается use.', uk: 'Після didn’t — use.', en: 'Remove "-d" after "didn’t".' } },
    ],
    exercises: [
      { id: 'ex-pcon-1', before: 'I', after: 'my email when the power went out.', answer: 'was checking', options: ['checked', 'was checking', 'check', 'have checked'], translation: { ru: 'Я проверял почту, когда выключили свет.', uk: 'Я перевіряв пошту, коли зникло світло.', en: 'Interrupted background action.' }, explanation: { ru: 'Длительный фон до прерывания → was checking.', uk: 'Фонова дія → was checking.', en: 'Ongoing interrupted action takes Past Continuous.' } },
    ],
    quiz: [
      { id: 'qz-pcon-1', prompt: { ru: 'Выберите правильную форму:', uk: 'Оберіть правильну форму:', en: 'Pick the accurate choice:' }, options: ['I am used to wake up early.', 'I am used to waking up early.', 'I used to waking up early.', 'Did you used to play chess?'], correctIndex: 1, explanation: { ru: 'В be used to слово to — предлог, после него идёт -ing.', uk: 'be used to + -ing.', en: '"be used to" requires a gerund (-ing).' } },
    ],
  },
  {
    id: 'gram-b1-conditionals',
    cefr: 'B1',
    category: 'conditionals',
    title: { ru: 'Условные предложения 0, 1 и 2', uk: 'Умовні речення 0, 1 та 2', en: 'Zero, First & Second Conditionals' },
    explanation: {
      ru: 'Zero — законы и факты (If + Present, Present). First — реальная перспектива будущего (If + Present, will + V1). Second — маловероятная или воображаемая ситуация сейчас (If + Past Simple, would + V1).',
      uk: 'Zero — факти; First — реальне майбутнє; Second — уявне теперішнє.',
      en: 'Zero states facts; First describes real future outcomes; Second imagines unlikely or unreal present situations.',
    },
    formula: '0: If V1, V1 | 1: If V1, will V1 | 2: If V2 (were), would V1',
    affirmative: 'If we leave now, we will catch the train.',
    negative: 'If I didn’t need this job, I would travel all year.',
    question: 'What would you do if you won a scholarship?',
    examples: [
      { en: 'If you heat ice, it melts.', ru: 'Если нагреть лёд, он тает.', uk: 'Якщо нагріти лід, він тане.' },
      { en: 'Unless we avoid waste, costs will rise.', ru: 'Если мы не избежим потерь, расходы вырастут.', uk: 'Якщо не уникнемо втрат, витрати зростуть.' },
    ],
    comparison: {
      ru: 'First (If I get the offer, I’ll move — вполне реально) vs Second (If I got the offer, I’d move — гипотеза).',
      uk: 'First — реальний шанс; Second — гіпотеза.',
      en: 'Compare probability: First treats it as likely; Second frames it as hypothetical.',
    },
    exceptions: {
      ru: 'Во 2-м типе в формальном стиле для всех лиц предпочитают were: If I were you...',
      uk: 'У 2-му типі часто вживають were: If I were you.',
      en: 'Prefer "were" in formal Second Conditionals: "If I were you..."',
    },
    commonMistakes: [
      { wrong: 'If it will rain tomorrow, we will cancel.', right: 'If it rains tomorrow, we will cancel.', note: { ru: 'В части с if глагол will не ставится.', uk: 'У частині з if will не ставимо.', en: 'Never put "will" inside the if-clause.' } },
    ],
    exercises: [
      { id: 'ex-c1-1', before: 'If she', after: 'more time, she would learn German.', answer: 'had', options: ['has', 'had', 'will have', 'would have'], translation: { ru: 'Будь у неё больше времени, она учила бы немецкий.', uk: 'Якби вона мала більше часу, вчила б німецьку.', en: 'Unreal present condition.' }, explanation: { ru: 'В главном предложении would → в if ставим Past Simple (had).', uk: 'Second Conditional → had.', en: 'Second Conditional pairs Past Simple with "would".' } },
    ],
    quiz: [
      { id: 'qz-c1-1', prompt: { ru: 'Замените "if not" одним словом:', uk: 'Замініть "if not" одним словом:', en: 'Which linker equals "if not"?' }, options: ['despite', 'unless', 'since', 'although'], correctIndex: 1, explanation: { ru: 'unless = if ... not (без второго отрицания!).', uk: 'unless = if ... not.', en: '"unless" already carries negative meaning.' } },
    ],
  },
  {
    id: 'gram-b1-passive',
    cefr: 'B1',
    category: 'voice',
    title: { ru: 'Пассивный залог и безличный пассив', uk: 'Пасивний стан і безособовий пасив', en: 'Passive Voice & Causative' },
    explanation: {
      ru: 'Passive Voice выносит на первое место объект или результат, когда исполнитель неизвестен, очевиден или неважен (особенно в новостях и науке). Формула неизменна: be (в нужном времени) + V3.',
      uk: 'Пасив фокусує увагу на результаті чи об’єкті: be (у потрібному часі) + V3.',
      en: 'Focus on the action or recipient rather than the agent using tense-matched "be" + past participle (V3).',
    },
    formula: 'Object + be (am/is/are/was/were/been) + V3 (+ by agent)',
    affirmative: 'The report was approved yesterday.',
    negative: 'These figures aren’t published yet.',
    question: 'When will the app be updated?',
    examples: [
      { en: 'It is widely believed that sleep boosts memory.', ru: 'Широко известно, что сон улучшает память.', uk: 'Загальновизнано, що сон покращує пам’ять.' },
      { en: 'I had my phone repaired last week.', ru: 'Мне починили телефон на прошлой неделе.', uk: 'Мені полагодили телефон минулого тижня.' },
    ],
    comparison: {
      ru: 'I repaired the laptop (сам починил) vs I had the laptop repaired (поручил мастеру).',
      uk: 'I repaired — сам; I had it repaired — скористався сервісом.',
      en: 'Use causative "have something done" when you arrange for someone else to do the task.',
    },
    exceptions: {
      ru: 'Непереходные глаголы (arrive, happen, sleep, appear) в пассив не ставятся.',
      uk: 'Неперехідні дієслова (happen, appear) не утворюють пасив.',
      en: 'Intransitive verbs like "happen", "arrive", and "appear" cannot be passivised.',
    },
    commonMistakes: [
      { wrong: 'The accident was happened last night.', right: 'The accident happened last night.', note: { ru: 'happen не имеет пассивной формы.', uk: 'happen не буває в пасиві.', en: 'Never passivise "happen".' } },
    ],
    exercises: [
      { id: 'ex-pas-1', before: 'All orders', after: 'within 24 hours.', answer: 'are shipped', options: ['ship', 'are shipped', 'were ship', 'shipped by'], translation: { ru: 'Все заказы отправляются за 24 часа.', uk: 'Усі замовлення надсилаються за 24 години.', en: 'Regular passive process.' }, explanation: { ru: 'Регулярный процесс над объектом → are + V3.', uk: 'Present Simple Passive → are shipped.', en: 'Present Simple Passive needs am/is/are + V3.' } },
    ],
    quiz: [
      { id: 'qz-pas-1', prompt: { ru: 'Выберите правильный безличный пассив:', uk: 'Оберіть вірний безособовий пасив:', en: 'Select the accurate impersonal passive:' }, options: ['He is believe to lead the project.', 'He is believed to lead the project.', 'It believed that he leads.', 'He believed to lead.'], correctIndex: 1, explanation: { ru: 'be + V3 + to-infinitive: is believed to lead.', uk: 'is believed to lead.', en: 'Impersonal passive uses "is believed to + verb".' } },
    ],
  },
  {
    id: 'gram-b1-questions',
    cefr: 'B1',
    category: 'syntax',
    title: { ru: 'Косвенные и разделительные вопросы', uk: 'Непрямі та розділові питання', en: 'Indirect & Tag Questions' },
    explanation: {
      ru: 'Косвенные вопросы звучат намного вежливее (Could you tell me..., Do you know...), НО внутри них порядок слов остаётся ПРЯМЫМ, как в утверждении! Разделительные вопросы (tags) переспрашивают согласие.',
      uk: 'У непрямих питаннях порядок слів прямий (без do/does перед підметом).',
      en: 'After polite openers like "Could you tell me...", revert immediately to statement word order. Tag questions mirror the auxiliary in reverse.',
    },
    formula: 'Could you tell me + Wh-/if + Subject + Verb | Positive clause, negative tag?',
    affirmative: 'Could you tell me where the gate is?',
    negative: 'She doesn’t mind waiting, does she?',
    question: 'You have met David before, haven’t you?',
    examples: [
      { en: 'I wonder if they received our message.', ru: 'Интересно, получили ли они наше сообщение.', uk: 'Цікаво, чи отримали вони наше повідомлення.' },
      { en: 'Let’s take a short break, shall we?', ru: 'Давайте сделаем перерыв, ладно?', uk: 'Зробімо паузу, гаразд?' },
    ],
    comparison: {
      ru: 'Прямой: Where is the bank? Косвенный: Do you know where the bank is?',
      uk: 'Прямий: Where is...? Непрямий: Do you know where ... is?',
      en: 'In direct questions the verb jumps ahead; in indirect questions it stays after the subject.',
    },
    exceptions: {
      ru: 'I am right, aren’t I? (хвостик с I am — aren’t I, а с Let’s — shall we).',
      uk: 'I am → aren’t I? | Let’s → shall we?',
      en: 'Use the irregular tags "aren’t I?" after "I am" and "shall we?" after "Let’s".',
    },
    commonMistakes: [
      { wrong: 'Do you know what time does the train leave?', right: 'Do you know what time the train leaves?', note: { ru: 'Уберите does и верните -s к основному глаголу.', uk: 'Приберіть does і поставте прямий порядок.', en: 'Remove "does" inside indirect questions.' } },
    ],
    exercises: [
      { id: 'ex-iq-1', prompt: { ru: 'Выберите вежливый вопрос без ошибки:', uk: 'Оберіть ввічливе питання без помилки:', en: 'Pick the correct indirect question:' }, options: ['Could you tell me where is the exit?', 'Could you tell me where the exit is?', 'Could you tell me where does the exit?', 'Could you tell me is where the exit?'], correctIndex: 1, explanation: { ru: 'Прямой порядок после where: the exit is.', uk: 'Прямий порядок: the exit is.', en: 'Keep statement word order after "where".' } },
    ],
    quiz: [
      { id: 'qz-iq-1', prompt: { ru: 'Выберите правильный tag: "I am on time, ___?"', uk: 'Оберіть правильний tag: "I am on time, ___?"', en: 'Complete the tag question:' }, options: ['am I not', 'amn’t I', 'aren’t I', 'isn’t I'], correctIndex: 2, explanation: { ru: 'Стандартный разговорный tag для I am — aren’t I?', uk: 'Для I am → aren’t I.', en: 'Standard English uses "aren’t I?" as the tag for "I am".' } },
    ],
  },
  {
    id: 'gram-b1-gerund',
    cefr: 'B1',
    category: 'verbs',
    title: { ru: 'Герундий (-ing) и инфинитив (to V)', uk: 'Герундій (-ing) та інфінітив (to V)', en: 'Gerund vs To-Infinitive' },
    explanation: {
      ru: 'После предлогов (of, on, about, without, after) всегда идёт герундий (-ing). Глаголы enjoy, avoid, mind, finish, suggest требуют -ing, а decide, hope, manage, promise, refuse — to-инфинитив.',
      uk: 'Після прийменників завжди -ing. enjoy/avoid/mind → -ing; decide/hope/promise → to V.',
      en: 'Follow every preposition with verb-ing. Memorize core verb patterns: enjoy/avoid + -ing vs decide/manage + to-infinitive.',
    },
    formula: 'Preposition + V-ing | avoid/enjoy/mind + V-ing | decide/plan/promise + to V',
    affirmative: 'She enjoys solving tricky puzzles.',
    negative: 'We decided not to delay the launch.',
    question: 'Would you mind opening the window?',
    examples: [
      { en: 'Please carry on reading aloud.', ru: 'Продолжайте читать вслух.', uk: 'Продовжуйте читати вголос.' },
      { en: 'Remember to lock the door. (не забудь сделать)', ru: 'Не забудь закрыть дверь.', uk: 'Не забудь зачинити двері.' },
    ],
    comparison: {
      ru: 'stop smoking = бросил курить навсегда; stop to smoke = остановился, чтобы закурить.',
      uk: 'stop doing — припинив; stop to do — зупинився заради дії.',
      en: '"remember doing" recalls the past; "remember to do" reminds you of a future task.',
    },
    exceptions: {
      ru: 'После make и let идёт голый инфинитив без to: Let me explain.',
      uk: 'Після make і let — інфінітив без to.',
      en: 'Use bare infinitive after "let" and active "make": "She made us laugh."',
    },
    commonMistakes: [
      { wrong: 'He avoided to answer my question.', right: 'He avoided answering my question.', note: { ru: 'avoid требует -ing форму.', uk: 'avoid вимагає -ing.', en: '"avoid" is always followed by a gerund.' } },
    ],
    exercises: [
      { id: 'ex-ger-1', before: 'Thank you for', after: 'so quickly.', answer: 'replying', options: ['reply', 'to reply', 'replying', 'replied'], translation: { ru: 'Спасибо за быстрый ответ.', uk: 'Дякую за швидку відповідь.', en: 'Thanks for replying.' }, explanation: { ru: 'После предлога for ставим -ing.', uk: 'Після прийменника for — -ing.', en: 'Preposition "for" demands verb-ing.' } },
    ],
    quiz: [
      { id: 'qz-ger-1', prompt: { ru: 'Что значит "I stopped to call my mum"?', uk: 'Що означає "I stopped to call my mum"?', en: 'Pick the exact meaning:' }, options: ['I never call my mum anymore.', 'I paused what I was doing in order to call her.', 'I forgot to call her.', 'I finished calling her.'], correctIndex: 1, explanation: { ru: 'stop + to V = остановился, чтобы сделать новое действие.', uk: 'stop + to V = зупинився заради дії.', en: '"stop to do" expresses purpose.' } },
    ],
  },
  {
    id: 'gram-b1-relative',
    cefr: 'B1',
    category: 'syntax',
    title: { ru: 'Определительные придаточные (Relative)', uk: 'Означальні підрядні (Relative)', en: 'Defining & Non-Defining Relative Clauses' },
    explanation: {
      ru: 'who — для людей, which — для вещей, where — для места, whose — принадлежность. В пояснительных (non-defining) придаточных ставятся запятые, и слово that использовать НЕЛЬЗЯ.',
      uk: 'who — люди, which — речі, whose — належність. Після коми that заборонено.',
      en: 'Use who/which/whose/where to link extra detail. Never substitute "that" inside comma-separated non-defining clauses.',
    },
    formula: 'Defining (no commas): who/which/that | Non-defining (, ... ,): who/which (NO that)',
    affirmative: 'The colleague who helped me works remotely.',
    negative: 'My bike, which I bought in 2020, rarely breaks down.',
    question: 'Is that the author whose book won the prize?',
    examples: [
      { en: 'Kyiv, which sits on the Dnipro, is full of green parks.', ru: 'Киев, стоящий на Днепре, полон зелёных парков.', uk: 'Київ, що стоїть на Дніпрі, сповнений зелених парків.' },
      { en: 'The café where we first met still serves great espresso.', ru: 'Кафе, где мы впервые встретились, всё ещё варит отличный эспрессо.', uk: 'Кав’ярня, де ми вперше зустрілися, досі готує чудовий еспресо.' },
    ],
    comparison: {
      ru: 'who (человек) vs whose (чей): The friend whose car broke down.',
      uk: 'who (хто) vs whose (чий).',
      en: 'Don’t confuse "who’s" (who is) with possessive "whose".',
    },
    exceptions: {
      ru: 'В defining-части можно опустить местоимение, если оно дополнение: The book (that) I read.',
      uk: 'У defining-реченні додаток that/which можна опустити.',
      en: 'Object pronouns can be omitted in defining clauses: "The app I use daily."',
    },
    commonMistakes: [
      { wrong: 'My laptop, that is brand new, froze.', right: 'My laptop, which is brand new, froze.', note: { ru: 'В non-defining после запятой нельзя ставить that.', uk: 'Після коми that заборонено.', en: 'Replace "that" with "which" after a comma.' } },
    ],
    exercises: [
      { id: 'ex-rel-1', before: 'That is the designer', after: 'portfolio impressed the jury.', answer: 'whose', options: ['who', 'which', 'whose', 'who’s'], translation: { ru: 'Это дизайнер, чьё портфолио впечатлило жюри.', uk: 'Це дизайнер, чиє портфоліо вразило журі.', en: 'Possessive relative pronoun.' }, explanation: { ru: 'Чьё портфолио = whose.', uk: 'Чиє портфоліо = whose.', en: '"whose" shows possession before a noun.' } },
    ],
    quiz: [
      { id: 'qz-rel-1', prompt: { ru: 'Выберите правильный вариант с запятыми:', uk: 'Оберіть вірний варіант із комами:', en: 'Pick the accurate non-defining clause:' }, options: ['Rome, that is ancient, attracts millions.', 'Rome, which is ancient, attracts millions.', 'Rome, who is ancient, attracts millions.', 'Rome that is ancient, attracts millions.'], correctIndex: 1, explanation: { ru: 'После запятой для города/предмета — which.', uk: 'Після коми — which.', en: 'Non-defining clauses require "which", never "that".' } },
    ],
  },
  {
    id: 'gram-b2-past-perfect',
    cefr: 'B2',
    category: 'tenses',
    title: { ru: 'Past Perfect и Future Perfect', uk: 'Past Perfect і Future Perfect', en: 'Perfect Aspects: Earlier Past & Future Deadlines' },
    explanation: {
      ru: 'Past Perfect (had + V3) показывает действие, завершившееся ДО другого события в прошлом. Future Perfect (will have + V3) подводит итог к определённому моменту в будущем (by 2028, by Friday).',
      uk: 'Past Perfect — дія ДО іншої минулої дії. Future Perfect — результат ДО моменту в майбутньому.',
      en: 'Past Perfect marks the earlier of two past events; Future Perfect previews completion before a future deadline.',
    },
    formula: 'had + V3 (before V2) | will have + V3 (by + future time)',
    affirmative: 'By the time we arrived, the flight had already boarded.',
    negative: 'She hadn’t checked the figures before the meeting.',
    question: 'Will you have finished the course by December?',
    examples: [
      { en: 'By next spring, I will have mastered B2 grammar.', ru: 'К следующей весне я освою грамматику B2.', uk: 'До наступної весни я опаную граматику B2.' },
      { en: 'When we reached the station, the last train had already left.', ru: 'Когда мы добрались до станции, последний поезд уже ушёл.', uk: 'Коли ми дісталися станції, останній потяг уже пішов.' },
    ],
    comparison: {
      ru: 'When I arrived, he left (сразу после). When I arrived, he had left (до моего прихода).',
      uk: 'he left — після; he had left — ще до приходу.',
      en: 'Sequence shifts completely between Past Simple and Past Perfect.',
    },
    exceptions: {
      ru: 'Если порядок очевиден через after/before, Past Simple часто допустим, но Past Perfect звучит точнее на экзаменах.',
      uk: 'На іспитах з before/after краще зберігати Past Perfect.',
      en: 'Use Past Perfect in exams to make sequencing unambiguous.',
    },
    commonMistakes: [
      { wrong: 'By 2030, they will finish the bridge.', right: 'By 2030, they will have finished the bridge.', note: { ru: 'Предлог by + срок требует Future Perfect.', uk: 'by + дедлайн → Future Perfect.', en: '"by + deadline" signals Future Perfect completion.' } },
    ],
    exercises: [
      { id: 'ex-perf-1', before: 'By noon tomorrow, we', after: 'all 50 tests.', answer: 'will have graded', options: ['grade', 'will grade', 'will have graded', 'graded'], translation: { ru: 'К завтрашнему полудню мы проверим все 50 тестов.', uk: 'До завтрашнього полудня ми перевіримо всі 50 тестів.', en: 'Completed before a future deadline.' }, explanation: { ru: 'by noon tomorrow → will have + V3.', uk: 'by noon tomorrow → Future Perfect.', en: 'Deadline marker "by" triggers "will have + V3".' } },
    ],
    quiz: [
      { id: 'qz-perf-1', prompt: { ru: 'Что произошло первым: "He realized he had deleted the file"?', uk: 'Що сталося першим?', en: 'Which action happened first?' }, options: ['He realized it.', 'He deleted the file.', 'Both happened together.', 'Neither happened.'], correctIndex: 1, explanation: { ru: 'had deleted стоит в Past Perfect — значит, файл удалили раньше осознания.', uk: 'had deleted відбулося раніше.', en: 'Past Perfect always precedes the Past Simple action.' } },
    ],
  },
  {
    id: 'gram-b2-conditionals',
    cefr: 'B2',
    category: 'conditionals',
    title: { ru: 'Third & Mixed Conditionals + wish', uk: 'Third & Mixed Conditionals + wish', en: 'Unreal Past & Mixed Conditionals' },
    explanation: {
      ru: 'Third Conditional разбирает прошлое, которое нельзя изменить (If + Past Perfect, would have + V3). Mixed Conditional связывает прошлую причину с результатом в настоящем (If we had vetted the data, the gap would not persist now).',
      uk: 'Third — альтернативне минуле; Mixed — минула причина з теперішнім наслідком.',
      en: 'Third reimagines an alternate past; Mixed bridges a past choice straight into a present outcome.',
    },
    formula: '3rd: If had V3, would have V3 | Mixed: If had V3, would V1 (now)',
    affirmative: 'If they had prepared earlier, the launch would have succeeded.',
    negative: 'If we hadn’t skipped testing, this bug wouldn’t exist now.',
    question: 'Do you wish you had taken that opportunity?',
    examples: [
      { en: 'Had we known earlier, we would have intervened.', ru: 'Знай мы раньше, мы бы вмешались.', uk: 'Знай ми раніше, ми б втрутилися.' },
      { en: 'I wish I spoke Spanish fluently.', ru: 'Жаль, что я не говорю свободно по-испански.', uk: 'Шкода, що я не розмовляю вільно іспанською.' },
    ],
    comparison: {
      ru: 'wish + Past Simple (сожаление о настоящем); wish + Past Perfect (сожаление о прошлом).',
      uk: 'wish + Past Simple — теперішнє; wish + Past Perfect — минуле.',
      en: 'Shift one tense back after "wish" and "if only" for present vs past regrets.',
    },
    exceptions: {
      ru: 'В формальном B2/C1 if опускают через инверсию: Had I known = If I had known.',
      uk: 'Had I known замінює If I had known.',
      en: 'Invert "had" to drop "if" in formal prose: "Had we consulted..."',
    },
    commonMistakes: [
      { wrong: 'If I would have known, I would help.', right: 'If I had known, I would have helped.', note: { ru: 'В части с if никогда не ставится would.', uk: 'У частині з if не ставимо would.', en: 'Keep "would" strictly out of the if-clause.' } },
    ],
    exercises: [
      { id: 'ex-mc-1', before: 'If she had saved money last year, she', after: 'free to travel now.', answer: 'would be', options: ['would have been', 'would be', 'will be', 'had been'], translation: { ru: 'Если бы она накопила в прошлом году, сейчас была бы свободна путешествовать.', uk: 'Якби заощадила торік, зараз могла б подорожувати.', en: 'Mixed conditional: past cause → present result.' }, explanation: { ru: 'Слово now указывает на результат в настоящем → would be.', uk: 'Слово now → would be.', en: 'Present result marker "now" requires "would + base verb".' } },
    ],
    quiz: [
      { id: 'qz-mc-1', prompt: { ru: 'Выберите формальную замену для "If we had checked..."', uk: 'Оберіть формальну заміну для "If we had checked..."', en: 'Select the formal inverted equivalent:' }, options: ['Did we checked...', 'Had we checked...', 'Have we checked...', 'Were we checked...'], correctIndex: 1, explanation: { ru: 'Инверсия в Third Conditional начинается с Had + S + V3.', uk: 'Had + підмет + V3.', en: 'Drop "if" and front "Had" for formal inversion.' } },
    ],
  },
  {
    id: 'gram-b2-reported',
    cefr: 'B2',
    category: 'syntax',
    title: { ru: 'Косвенная речь и reporting verbs', uk: 'Непряма мова й reporting verbs', en: 'Reported Speech & Reporting Verbs' },
    explanation: {
      ru: 'При пересказе слов из прошлого времена сдвигаются на шаг назад (am → was, will → would, V2 → had V3). Продвинутый стиль заменяет однообразное said на точные глаголы: deny + -ing, admit + -ing, refuse + to, warn sb to/not to.',
      uk: 'Часи зсуваються на крок назад. Замінюйте said точними дієсловами: deny, admit, warn, insist.',
      en: 'Backshift tenses when reporting past statements, and elevate repetitive "said" with precise verb patterns (deny doing, refuse to do).',
    },
    formula: 'deny/admit/suggest + V-ing | promise/refuse/agree + to V | warn/advise + sb + (not) to V',
    affirmative: 'He denied leaking the report.',
    negative: 'They warned us not to underestimate the timing.',
    question: 'Did she ask whether we had confirmed the venue?',
    examples: [
      { en: 'She insisted on reviewing every figure.', ru: 'Она настояла на проверке каждой цифры.', uk: 'Вона наполягла на перевірці кожної цифри.' },
      { en: 'He promised to send the final draft by noon.', ru: 'Он пообещал прислать финальный черновик к полудню.', uk: 'Він пообіцяв надіслати фінальну чернетку до полудня.' },
    ],
    comparison: {
      ru: 'say (без адресата: said that) vs tell (с адресатом: told me that).',
      uk: 'say that vs tell me that.',
      en: '"tell" always requires a personal object; "say" does not.',
    },
    exceptions: {
      ru: 'Общеизвестные факты или актуальные истины часто не сдвигают время.',
      uk: 'Актуальні факти можна не зсувати.',
      en: 'Skip backshifting when the original statement remains universally true now.',
    },
    commonMistakes: [
      { wrong: 'He suggested to postpone the meeting.', right: 'He suggested postponing the meeting.', note: { ru: 'suggest + -ing (или that sb should V1), но не to V!', uk: 'suggest + -ing, без to!', en: 'Never use "suggest + to-infinitive".' } },
    ],
    exercises: [
      { id: 'ex-rep-1', before: 'The witness denied', after: 'near the building.', answer: 'being', options: ['to be', 'be', 'being', 'been'], translation: { ru: 'Свидетель отрицал, что был рядом со зданием.', uk: 'Свідок заперечував, що був поруч.', en: '"deny" takes gerund.' }, explanation: { ru: 'После deny всегда ставим -ing.', uk: 'deny + -ing.', en: 'Always follow "deny" with a gerund.' } },
    ],
    quiz: [
      { id: 'qz-rep-1', prompt: { ru: 'Выберите точное предложение с "suggest":', uk: 'Оберіть вірне речення із "suggest":', en: 'Choose the correct pattern:' }, options: ['She suggested me to rest.', 'She suggested resting.', 'She suggested to rest.', 'She suggested for rest.'], correctIndex: 1, explanation: { ru: 'suggest требует -ing форму.', uk: 'suggest + -ing.', en: 'Use "suggest + verb-ing" or "suggest (that) + clause".' } },
    ],
  },
  {
    id: 'gram-b2-gerund-to',
    cefr: 'B2',
    category: 'verbs',
    title: { ru: 'Устойчивые конструкции to + V-ing', uk: 'Стійкі конструкції to + V-ing', en: 'Prepositional "to" + Gerund' },
    explanation: {
      ru: 'Любимая ловушка НМТ, ЗНО и Cambridge B2/C1! В связках look forward to, be used to, object to, be committed to, in addition to слово "to" — предлог, а НЕ часть инфинитива. Поэтому далее идёт существительное или V-ing!',
      uk: 'У фразах look forward to, object to, be used to слово "to" — прийменник, тому далі йде V-ing!',
      en: 'In look forward to, object to, be committed to, and confess to, "to" acts as a preposition—requiring a noun or -ing gerund.',
    },
    formula: 'look forward to / object to / get used to / devoted to + V-ing',
    affirmative: 'I look forward to seeing your results.',
    negative: 'Several members objected to raising the fee.',
    question: 'Are you accustomed to presenting in English?',
    examples: [
      { en: 'In addition to speaking French, she writes essays in Italian.', ru: 'Помимо французского, она пишет эссе на итальянском.', uk: 'Крім французької, вона пише есе італійською.' },
      { en: 'I am slowly getting used to waking up at six.', ru: 'Я постепенно привыкаю просыпаться в шесть утра.', uk: 'Я поступово звикаю прокидатися о шостій ранку.' },
    ],
    comparison: {
      ru: 'want to see (инфинитив) vs look forward to seeing (предлог + герундий).',
      uk: 'want to see vs look forward to seeing.',
      en: 'Test by replacing the verb with a noun ("I look forward to the trip" → therefore "-ing"!).',
    },
    exceptions: {
      ru: 'Глагол prefer принимает both: prefer A to B (предлог) / prefer doing A to doing B.',
      uk: 'prefer doing A to doing B.',
      en: 'Notice "prefer" also uses prepositional "to": "I prefer reading to watching TV."',
    },
    commonMistakes: [
      { wrong: 'I look forward to hear from you.', right: 'I look forward to hearing from you.', note: { ru: 'Самая частая ошибка в деловых письмах!', uk: 'Найчастіша помилка в ділових листах!', en: 'Always write "look forward to hearing" in emails.' } },
    ],
    exercises: [
      { id: 'ex-gt-1', before: 'They are committed to', after: 'carbon emissions.', answer: 'reducing', options: ['reduce', 'reducing', 'reduced', 'be reduce'], translation: { ru: 'Они стремятся сократить выбросы.', uk: 'Вони прагнуть скоротити викиди.', en: 'Prepositional "to" + gerund.' }, explanation: { ru: 'be committed to + V-ing.', uk: 'committed to + -ing.', en: '"committed to" takes a gerund.' } },
    ],
    quiz: [
      { id: 'qz-gt-1', prompt: { ru: 'Где ошибка?', uk: 'Де помилка?', en: 'Spot the incorrect sentence:' }, options: ['She is used to commuting by train.', 'I object to paying extra.', 'We look forward to meet you soon.', 'In addition to coding, he designs UI.'], correctIndex: 2, explanation: { ru: 'Правильно: look forward to meeting you soon.', uk: 'Правильно: to meeting.', en: 'Fix "to meet" → "to meeting".' } },
    ],
  },
  {
    id: 'gram-b2-contrast',
    cefr: 'B2',
    category: 'syntax',
    title: { ru: 'Контраст и уступка (despite / although)', uk: 'Контраст і поступка (despite / although)', en: 'Contrast Linkers: Despite vs Although' },
    explanation: {
      ru: 'despite / in spite of — предлоги, после них идёт СУЩЕСТВИТЕЛЬНОЕ или V-ing (никогда не пишите despite of!). although / even though / while — союзы, после них идёт полное предложение (подлежащее + глагол).',
      uk: 'despite / in spite of + іменник/-ing; although / even though + підмет + дієслово.',
      en: 'Pair "despite / in spite of" with nouns or -ing; pair "although / even though" with full subject–verb clauses.',
    },
    formula: 'despite / in spite of + noun / V-ing | although / even though + S + V',
    affirmative: 'Despite the tight deadline, the team delivered cleanly.',
    negative: 'Although it was raining, we walked to the pier.',
    question: 'Did they proceed in spite of the drawbacks?',
    examples: [
      { en: 'Despite being exhausted, she kept her composure.', ru: 'Несмотря на усталость, она сохранила спокойствие.', uk: 'Попри втому, вона зберегла спокій.' },
      { en: 'Even though the budget was cut, the team shipped on time.', ru: 'Хотя бюджет урезали, команда сдала проект в срок.', uk: 'Хоча бюджет скоротили, команда здала проєкт вчасно.' },
    ],
    comparison: {
      ru: 'however начинает новое предложение с запятой, а although соединяет части внутри одного.',
      uk: 'however розділяє речення; although об’єднує частини в одному.',
      en: 'Use "however" between sentences (". However, ..."), not as a comma-splice joiner.',
    },
    exceptions: {
      ru: 'Конструкция "despite the fact that + S + V" позволяет присоединить целое предложение.',
      uk: 'despite the fact that дозволяє додати повне речення.',
      en: 'Add "the fact that" when you want a full clause after "despite".',
    },
    commonMistakes: [
      { wrong: 'Despite of the delay, everyone waited.', right: 'Despite the delay, everyone waited.', note: { ru: 'despite НИКОГДА не употребляется с of!', uk: 'despite ніколи не має of!', en: 'Never write "despite of".' } },
    ],
    exercises: [
      { id: 'ex-con-1', before: '___', after: 'he studied hard, the exam surprised him.', answer: 'Although', options: ['Despite', 'In spite of', 'Although', 'Because of'], translation: { ru: 'Хотя он усердно учился, экзамен его удивил.', uk: 'Хоча він наполегливо вчився, іспит здивував.', en: 'Full clause needs "Although".' }, explanation: { ru: 'Далее идёт полное предложение (he studied) → Although.', uk: 'Підмет + дієслово → Although.', en: 'Use "Although" before a subject–verb clause.' } },
    ],
    quiz: [
      { id: 'qz-con-1', prompt: { ru: 'Выберите безошибочное предложение:', uk: 'Оберіть безпомилкове речення:', en: 'Pick the correct contrast clause:' }, options: ['Despite of being tired, he worked.', 'In spite the rain, we went out.', 'Despite the rain, we went out.', 'Although the rain, we went out.'], correctIndex: 2, explanation: { ru: 'despite + существительное без of.', uk: 'despite + іменник без of.', en: 'Only "Despite the rain" is grammatically accurate.' } },
    ],
  },
  {
    id: 'gram-c1-inversion',
    cefr: 'C1',
    category: 'syntax',
    title: { ru: 'Отрицательная инверсия C1', uk: 'Заперечна інверсія C1', en: 'Negative Adverb Inversion' },
    explanation: {
      ru: 'Вынесение ограничительных наречий (Rarely, Seldom, Never, Little, Not only, Hardly, No sooner, Only after) в начало предложения запускает вопросительный порядок слов ради высокой выразительности и академического авторитета.',
      uk: 'Винесення заперечних прислівників на початок запускає питальний порядок слів для сильного акценту.',
      en: 'Fronting negative or restrictive adverbs triggers subject–auxiliary inversion for dramatic, authoritative C1 prose.',
    },
    formula: 'Rarely / Never / Not only + aux (do/did/had/have) + Subject + Verb',
    affirmative: 'Rarely do we witness such coherent synthesis.',
    negative: 'Not only did she scrutinise the data, she spotted a hidden flaw.',
    question: 'No sooner had the keynote ended than questions erupted.',
    examples: [
      { en: 'Little did they realise the scale of the shift.', ru: 'Они и не подозревали о масштабе перемен.', uk: 'Вони й не підозрювали про масштаб змін.' },
      { en: 'Only after rigorous testing was the system approved.', ru: 'Лишь после строгой проверки систему одобрили.', uk: 'Лише після суворої перевірки систему схвалили.' },
    ],
    comparison: {
      ru: 'No sooner ... than (НЕ when!) vs Hardly / Scarcely ... when.',
      uk: 'No sooner ... than vs Hardly ... when.',
      en: 'Pair "No sooner" strictly with "than", and "Hardly/Scarcely" with "when".',
    },
    exceptions: {
      ru: 'В конструкциях с Only after / Only when инверсия происходит в ГЛАВНОЙ части, а не сразу после only!',
      uk: 'З Only after/when інверсія йде в ГОЛОВНІЙ частині.',
      en: 'With "Only when/after", invert the MAIN clause, not the subordinate clause.',
    },
    commonMistakes: [
      { wrong: 'Rarely we see such coherent analysis.', right: 'Rarely do we see such coherent analysis.', note: { ru: 'Обязательно выносите вспомогательный глагол перед подлежащим.', uk: 'Ставте допоміжне дієслово перед підметом.', en: 'Insert the auxiliary before the subject.' } },
    ],
    exercises: [
      { id: 'ex-inv-1', before: 'Seldom', after: 'such an unambiguous consensus emerge.', answer: 'does', options: ['is', 'does', 'did', 'has'], translation: { ru: 'Редко возникает столь однозначный консенсус.', uk: 'Рідко виникає такий однозначний консенсус.', en: 'Negative inversion in present simple.' }, explanation: { ru: 'Основной глагол emerge в настоящем времени → does.', uk: 'emerge → does.', en: 'Present simple main verb requires "does".' } },
    ],
    quiz: [
      { id: 'qz-inv-1', prompt: { ru: 'Выберите безупречную инверсию с "No sooner":', uk: 'Оберіть вірну інверсію з "No sooner":', en: 'Pick the correct correlative inversion:' }, options: ['No sooner had he spoken when applause began.', 'No sooner he had spoken than applause began.', 'No sooner had he spoken than applause began.', 'No sooner did he spoke than applause began.'], correctIndex: 2, explanation: { ru: 'No sooner + had + S + V3 ... than.', uk: 'No sooner ... than.', en: 'Match "No sooner" with Past Perfect inversion and "than".' } },
    ],
  },
  {
    id: 'gram-c1-subjunctive',
    cefr: 'C1',
    category: 'style',
    title: { ru: 'Формальное сослагательное (Mandative Subjunctive)', uk: 'Формальний умовний (Mandative Subjunctive)', en: 'The Mandative Subjunctive' },
    explanation: {
      ru: 'После выражений необходимости и настояния (vital, essential, crucial, insist, recommend, demand, propose) в формальном и дипломатическом английском после that используется ЧИСТАЯ основа глагола — без -s, без to и без изменения времени.',
      uk: 'Після vital, essential, insist, recommend у формальному стилі йде чисте дієслово без -s.',
      en: 'After adjectives/verbs of urgency or recommendation, formal English uses the bare base verb (even for he/she/it or "be").',
    },
    formula: 'It is essential / vital that + S + (not) + bare V1 / be',
    affirmative: 'It is vital that every option remain feasible.',
    negative: 'The board insisted that the clause not be altered.',
    question: 'Did counsel recommend that he submit a revision?',
    examples: [
      { en: 'They requested that the transcript be kept confidential.', ru: 'Они попросили сохранить стенограмму конфиденциальной.', uk: 'Вони попросили зберегти стенограму конфіденційною.' },
      { en: 'The chair proposed that every delegate submit one revision.', ru: 'Председатель предложил, чтобы каждый делегат внёс одну правку.', uk: 'Голова запропонував, щоб кожен делегат подав одну правку.' },
    ],
    comparison: {
      ru: 'Британский вариант часто добавляет should (that he should remain); американский предпочитает чистый subjunctive (that he remain).',
      uk: 'У Британії часто додають should, у США — чисту форму.',
      en: 'UK English often pairs "should + V1"; US/academic English prefers bare subjunctive.',
    },
    exceptions: {
      ru: 'Отрицание строится просто через not + V1 (без do/does!): vital that he not leave.',
      uk: 'Заперечення: not + V1 без do/does.',
      en: 'Negate subjunctives with plain "not" before the verb—never "doesn’t".',
    },
    commonMistakes: [
      { wrong: 'It is crucial that the policy remains viable.', right: 'It is crucial that the policy remain viable.', note: { ru: 'В мандативном subjunctive окончание -s опускается.', uk: 'Без закінчення -s: remain.', en: 'Drop third-person -s in the mandative subjunctive.' } },
    ],
    exercises: [
      { id: 'ex-sub-1', before: 'It is imperative that she', after: 'briefed immediately.', answer: 'be', options: ['is', 'be', 'was', 'being'], translation: { ru: 'Крайне важно, чтобы её сразу проинформировали.', uk: 'Вкрай важливо, щоб її одразу поінформували.', en: 'Passive subjunctive uses "be".' }, explanation: { ru: 'Чистая основа глагола to be → be.', uk: 'Основа → be.', en: 'Mandative passive uses bare "be + V3".' } },
    ],
    quiz: [
      { id: 'qz-sub-1', prompt: { ru: 'Как правильно образовать отрицание?', uk: 'Як правильно утворити заперечення?', en: 'Select the formal negative subjunctive:' }, options: ['We insist that he does not resign.', 'We insist that he not resign.', 'We insist that he no resign.', 'We insist that he didn’t resign.'], correctIndex: 1, explanation: { ru: 'Чистое отрицание not + base verb (resign).', uk: 'not + resign без does.', en: 'Formal subjunctive uses "not + bare verb".' } },
    ],
  },
  {
    id: 'gram-c1-hedging',
    cefr: 'C1',
    category: 'style',
    title: { ru: 'Хеджирование и номинализация', uk: 'Хеджування та номіналізація', en: 'Academic Hedging & Nominalisation' },
    explanation: {
      ru: 'Академическая и экспертная речь избегает голословной категоричности («все знают», «это точно докажет»). Хеджирование калибрует степень уверенности (arguably, tends to, appears to, may indicate), а номинализация уплотняет глаголы в точные понятия.',
      uk: 'Хеджування калібрує впевненість тези, а номіналізація робить стиль щільнішим і точнішим.',
      en: 'Calibrate claims responsibly with epistemic hedging (arguably, tends to, appears to), and tighten clauses via nominalisation.',
    },
    formula: 'Subject + tends to / appears to / may suggest | arguably + adjective',
    affirmative: 'These constraints arguably undermine arbitrary targets.',
    negative: 'The data does not conclusively substantiate that claim.',
    question: 'To what extent does this finding hold across regions?',
    examples: [
      { en: 'The rapid expansion of remote work has reshaped urban transit.', ru: 'Стремительный рост удалёнки изменил городской транспорт.', uk: 'Стрімке зростання віддаленої роботи змінило транспорт.' },
      { en: 'The survey tends to overrepresent younger respondents.', ru: 'Опрос, как правило, переоценивает долю молодых респондентов.', uk: 'Опитування зазвичай переоцінює частку молодих респондентів.' },
    ],
    comparison: {
      ru: 'Слабо: Everyone knows tests are unfair. C1: Standardised tests are arguably ill-suited to every learner.',
      uk: 'Слабо: Усі знають. C1: Arguably, ill-suited to every learner.',
      en: 'Move from sweeping absolutes to defensible, evidence-scoped assertions.',
    },
    exceptions: {
      ru: 'Не наслаивайте 3 хеджа подряд («It might possibly seem to tend to...») — это размывает смысл.',
      uk: 'Не ставте 3 хеджі поспіль — це псує ясність.',
      en: 'Avoid triple-hedging; one precise qualifier carries authority.',
    },
    commonMistakes: [
      { wrong: 'This proves 100% that policy fails.', right: 'These findings strongly suggest the policy falls short.', note: { ru: 'Заменяйте абсолюты на осторожную научную формулировку.', uk: 'Уникайте абсолютних заяв.', en: 'Replace overclaims with calibrated phrasing.' } },
    ],
    exercises: [
      { id: 'ex-hdg-1', prompt: { ru: 'Выберите наиболее точное академическое суждение:', uk: 'Оберіть найточніше академічне судження:', en: 'Pick the best hedged statement:' }, options: ['Remote work always boosts output.', 'Remote work appears to enhance focus for many teams.', 'Remote work obviously fixes everything.', 'It might perhaps probably help maybe.'], correctIndex: 1, explanation: { ru: 'Один чёткий хедж (appears to) + ограничение (for many teams).', uk: 'Один точний хедж без зайвих нашарувань.', en: 'Balanced hedging keeps clarity and credibility.' } },
    ],
    quiz: [
      { id: 'qz-hdg-1', prompt: { ru: 'Какое слово лучше всего уплотняет "decide quickly"?', uk: 'Яке слово найкраще замінює "decide quickly"?', en: 'Best nominalised upgrade for "decide quickly"?' }, options: ['quick decision-making', 'fastly decide', 'deciding fast', 'doing quick decides'], correctIndex: 0, explanation: { ru: 'Номинализация превращает глагольную фразу в точный термин.', uk: 'Номіналізація робить фразу компактною.', en: 'Nominalisation packs action into an abstract noun phrase.' } },
    ],
  },
  {
    id: 'gram-c1-clefts',
    cefr: 'C1',
    category: 'syntax',
    title: { ru: 'Cleft-структуры и фокус речи', uk: 'Cleft-структури та фокус мовлення', en: 'It- & What-Cleft Emphasis' },
    explanation: {
      ru: 'Cleft-предложения «раскалывают» простую фразу на две части, чтобы направить прожектор внимания ровно на ключевое слово — причину, человека или вывод.',
      uk: 'Cleft-речення підсвічують головну ідею, виводячи її в сильну позицію.',
      en: 'Cleft sentences split one clause into two so the listener’s spotlight lands squarely on your decisive point.',
    },
    formula: 'What + S + V + is/was + FOCUS | It is/was + FOCUS + that/who + rest',
    affirmative: 'What lends prose enduring power is restraint.',
    negative: 'It was not speed, but accuracy that won the contract.',
    question: 'Was it meticulous revision that removed the ambiguity?',
    examples: [
      { en: 'All I asked for was a coherent brief.', ru: 'Всё, о чём я просил, — связное техзадание.', uk: 'Усе, про що я просив, — чіткий бриф.' },
      { en: 'It was her quiet persistence that kept the project alive.', ru: 'Именно её тихое упорство сохранило проект живым.', uk: 'Саме її тиха наполегливість зберегла проєкт.' },
    ],
    comparison: {
      ru: 'Базово: Restraint matters. C1: What distinguishes eloquent prose is restraint.',
      uk: 'Базово: Стриманість важлива. C1: Що вирізняє вишукану прозу — стриманість.',
      en: 'Pseudo-clefts save new, high-impact information for the final beat of the sentence.',
    },
    exceptions: {
      ru: 'Если после what стоит список во множественном числе, допустимы is и are (is часто звучит цельнее).',
      uk: 'Зі списком у кінці припустимі is та are.',
      en: 'Use singular "is" to match the "What" clause, or "are" for plural emphasis.',
    },
    commonMistakes: [
      { wrong: 'What I need it is clarity.', right: 'What I need is clarity.', note: { ru: 'Лишнее местоимение it дублирует уже названное подлежащее.', uk: 'Зайве it дублює підмет.', en: 'Omit redundant "it" after a What-clause.' } },
    ],
    exercises: [
      { id: 'ex-clf-1', before: 'It was her candour', after: 'defused the tension.', answer: 'that', options: ['what', 'which', 'that', 'whose'], translation: { ru: 'Именно её прямота сняла напряжение.', uk: 'Саме її відвертість зняла напругу.', en: 'It-cleft takes "that" or "who".' }, explanation: { ru: 'В It-cleft для абстрактного понятия используем that.', uk: 'Для поняття в It-cleft → that.', en: 'Use "that" (or "who" for people) in It-clefts.' } },
    ],
    quiz: [
      { id: 'qz-clf-1', prompt: { ru: 'Выберите безупречный What-cleft:', uk: 'Оберіть вірний What-cleft:', en: 'Select the error-free pseudo-cleft:' }, options: ['What surprised us it was the tone.', 'What surprised us was the tone.', 'What surprised us, that was the tone.', 'That surprised us was the tone.'], correctIndex: 1, explanation: { ru: 'Без лишних it/that между частью what и глаголом was.', uk: 'Без зайвого it або that.', en: 'Keep the hinge clean: "What + clause + be + focus".' } },
    ],
  },
  {
    id: 'gram-c1-participles',
    cefr: 'C1',
    category: 'syntax',
    title: { ru: 'Причастные обороты (Having + V3)', uk: 'Дієприкметникові звороти (Having + V3)', en: 'Condensed Participle Clauses' },
    explanation: {
      ru: 'Причастные обороты сжимают громоздкие придаточные (because / after / when) в элегантную компактную фразу. ГЛАВНОЕ ПРАВИЛО: субъект оборота и подлежащее главной части обязаны совпадать!',
      uk: 'Дієприкметникові звороти роблять текст щільнішим. Підмет в обох частинах має збігатися!',
      en: 'Compress causal or sequential clauses with V-ing or Having + V3—always ensuring both clauses share the exact same subject.',
    },
    formula: 'Having + V3 (earlier cause/step), S + main verb | V-ing, S + main verb',
    affirmative: 'Having corroborated the testimony, the panel ruled.',
    negative: 'Not wishing to interrupt, she waited until the pause.',
    question: 'Realising the discrepancy, how did the auditors respond?',
    examples: [
      { en: 'Written in 1925, the essay still resonates today.', ru: 'Написанное в 1925 году, эссе откликается и сегодня.', uk: 'Написане у 1925 році, есе актуальне й нині.' },
      { en: 'Having weighed every risk, the board approved the merger.', ru: 'Взвесив все риски, совет одобрил слияние.', uk: 'Зваживши всі ризики, рада схвалила злиття.' },
    ],
    comparison: {
      ru: 'Актив: Reviewing the file, I found an error. Пассив: Reviewed carefully, the file looked sound.',
      uk: 'Актив — Reviewing; Пасив — Reviewed.',
      en: 'Use -ing for active agents and V3 (past participle) for passive recipients.',
    },
    exceptions: {
      ru: 'Слова вроде broadly speaking, considering, judging by закрепились как вводные и не считаются dangling.',
      uk: 'Ввідні considering, broadly speaking — дозволені винятки.',
      en: 'Fixed discourse markers like "broadly speaking" are exempt from subject matching.',
    },
    commonMistakes: [
      { wrong: 'Walking into the hall, the lights flickered.', right: 'Walking into the hall, I noticed the lights flickering.', note: { ru: '«Свет» не ходит! Исправляйте dangling participle.', uk: 'Світло не може заходити до зали!', en: 'Fix dangling participles by naming who performs the action.' } },
    ],
    exercises: [
      { id: 'ex-pt-1', before: '___', after: 'all sources, editors published the piece.', answer: 'Having verified', options: ['Verify', 'Having verified', 'Verified', 'To verify'], translation: { ru: 'Проверив все источники, редакторы опубликовали статью.', uk: 'Перевіривши всі джерела, редактори опублікували статтю.', en: 'Earlier completed action by same subject.' }, explanation: { ru: 'Предшествующее активное действие → Having + V3.', uk: 'Попередня активна дія → Having + V3.', en: 'Use "Having + V3" for a completed prior action.' } },
    ],
    quiz: [
      { id: 'qz-pt-1', prompt: { ru: 'Выберите фразу без "dangling participle":', uk: 'Оберіть речення без помилки підмета:', en: 'Pick the sentence with NO dangling participle:' }, options: ['Driving to work, a deer crossed the road.', 'Driving to work, she saw a deer cross the road.', 'Finished late, the editor liked the draft.', 'Reading closely, the paradox became clear.'], correctIndex: 1, explanation: { ru: 'Именно «she» ведёт машину — субъекты совпадают.', uk: 'Підмет збігається лише у варіанті з "she".', en: 'Only "she" can logically be driving.' } },
    ],
  },
  {
    id: 'gram-c1-modals',
    cefr: 'C1',
    category: 'modals',
    title: { ru: 'Модальные перфекты (must have / needn’t have)', uk: 'Модальні перфекти (must have / needn’t have)', en: 'Past Modals of Deduction & Hindsight' },
    explanation: {
      ru: 'Чтобы выразить логический вывод, упрёк или напрасный труд в прошлом, соедините модальный глагол с have + V3: must have (почти уверен, что было), can’t have (невозможно, чтобы было), might have (возможно), needn’t have (сделал зря).',
      uk: 'Модальні перфекти оцінюють минулі події: must have, can’t have, might have, needn’t have.',
      en: 'Attach "have + V3" to modal verbs for past certainty, impossibility, regret, or unnecessary effort.',
    },
    formula: 'must / can’t / could / might / should / needn’t + have + V3',
    affirmative: 'She must have anticipated the objection.',
    negative: 'He can’t have missed such a glaring error.',
    question: 'Should we have escalated the issue sooner?',
    examples: [
      { en: 'You needn’t have printed copies—everyone had a tablet.', ru: 'Зря вы распечатали копии — у всех были планшеты.', uk: 'Даремно роздрукували — у всіх були планшети.' },
      { en: 'They might have delayed the release to fix a subtle bug.', ru: 'Они могли отложить релиз ради исправления скрытой ошибки.', uk: 'Вони могли відкласти реліз заради виправлення помилки.' },
    ],
    comparison: {
      ru: 'needn’t have printed = напечатал зря; didn’t need to print = не было нужды (и вероятно не печатал).',
      uk: 'needn’t have — зробив даремно; didn’t need to — не було потреби.',
      en: '"needn’t have done" confirms the action happened unnecessarily.',
    },
    exceptions: {
      ru: 'Для отрицательного вывода («не может быть, чтобы») используем can’t have / couldn’t have, а НЕ mustn’t have!',
      uk: 'Неможливість у минулому — can’t have, не mustn’t have!',
      en: 'Use "can’t have" (never "mustn’t have") to deduce impossibility in the past.',
    },
    commonMistakes: [
      { wrong: 'She mustn’t have seen my email.', right: 'She can’t have seen my email.', note: { ru: 'mustn’t have не выражает логический вывод.', uk: 'Для висновку беріть can’t have.', en: 'Replace "mustn’t have" with "can’t have" for logical deduction.' } },
    ],
    exercises: [
      { id: 'ex-mp-1', before: 'You', after: 'a taxi—I was right outside waiting to drive you!', answer: 'needn’t have called', options: ['mustn’t call', 'needn’t have called', 'should have called', 'can’t have called'], translation: { ru: 'Зря ты вызвал такси — я ждал у входа!', uk: 'Даремно викликав таксі — я чекав біля входу!', en: 'Action happened needlessly.' }, explanation: { ru: 'Действие уже свершилось напрасно → needn’t have + V3.', uk: 'Дія сталася даремно → needn’t have + V3.', en: 'Use "needn’t have + V3" for wasted past actions.' } },
    ],
    quiz: [
      { id: 'qz-mp-1', prompt: { ru: 'Какая фраза выражает 99% уверенность, что он забыл?', uk: 'Яка фраза виражає майже повну впевненість?', en: 'Select near-certain past deduction:' }, options: ['He might have forgotten.', 'He must have forgotten.', 'He needn’t have forgotten.', 'He should have forgotten.'], correctIndex: 1, explanation: { ru: 'must have + V3 = уверенный логический вывод.', uk: 'must have = впевнений висновок.', en: '"must have" conveys strong logical certainty.' } },
    ],
  },
  {
    id: 'gram-c2-litotes',
    cefr: 'C2',
    category: 'style',
    title: { ru: 'Литота, недосказанность и ирония', uk: 'Літота, стриманість та іронія', en: 'Litotes, Understatement & Irony' },
    explanation: {
      ru: 'Высший пилотаж британской и литературной прозы — не кричать прилагательными, а сказать через сдержанное двойное отрицание (not inconsiderable = весьма значительный, no small feat = немалый подвиг) или элегантную литоту.',
      uk: 'Літота посилює думку через стримане подвійне заперечення (not inconsiderable, no small feat).',
      en: 'Litotes heightens authority and dry wit by affirming something through the negation of its opposite (not inconsiderable, hardly negligible).',
    },
    formula: 'not un-/in- + adj | hardly / scarcely + positive | no small + noun',
    affirmative: 'Resolving the impasse was no small feat.',
    negative: 'Her scepticism was not altogether unwarranted.',
    question: 'Isn’t that phrasing a trifle disingenuous?',
    examples: [
      { en: 'The proposal met with a not inconsiderable backlash.', ru: 'Предложение вызвало весьма ощутимую волну критики.', uk: 'Пропозиція спричинила відчутну хвилю критики.' },
      { en: 'Steering a century-old firm through upheaval is no mean feat.', ru: 'Провести вековую компанию через перемены — задача не из лёгких.', uk: 'Провести столітню компанію крізь зміни — неабияке досягнення.' },
    ],
    comparison: {
      ru: 'Вместо громкого very big risk — выверенное a far from trivial risk.',
      uk: 'Замість very big risk — a far from trivial risk.',
      en: 'Litotes calibrates tone cleanly without slipping into tabloid exaggeration.',
    },
    exceptions: {
      ru: 'Перебор с двойным отрицанием делает фразу туманной — применяйте одну литоту на абзац.',
      uk: 'Не перевантажуйте текст — одна літота звучить найсильніше.',
      en: 'One crisp understatement outperforms a paragraph of tangled negatives.',
    },
    commonMistakes: [
      { wrong: 'He was not unfriendly, which meant he was furious.', right: 'He was less than enthusiastic—a polite way of saying he disliked it.', note: { ru: 'not unfriendly значит «вполне дружелюбен», а не «разгневан».', uk: 'not unfriendly означає доброзичливий.', en: 'Respect polarity: "not unfriendly" leans positive.' } },
    ],
    exercises: [
      { id: 'ex-lit-1', prompt: { ru: 'Что точнее передаёт "not altogether persuasive"?', uk: 'Що означає "not altogether persuasive"?', en: 'Decode the understated nuance:' }, options: ['Overwhelmingly convincing', 'Somewhat unconvincing / flawed', 'Completely illegible', 'Entirely irrelevant'], correctIndex: 1, explanation: { ru: 'Мягкая академическая критика = не вполне убедительно.', uk: 'Стримана критика = не цілком переконливо.', en: 'British/academic understatement softens criticism.' } },
    ],
    quiz: [
      { id: 'qz-lit-1', prompt: { ru: 'Какая фраза является настоящей литотой?', uk: 'Яка фраза є справжньою літотою?', en: 'Identify the authentic litotes:' }, options: ['It was an astonishing triumph!', 'It was no mean achievement.', 'It was really very good.', 'It succeeded tremendously.'], correctIndex: 1, explanation: { ru: 'no mean achievement = весьма впечатляющее достижение.', uk: 'no mean achievement = чимале досягнення.', en: '"no mean achievement" affirms greatness via negation.' } },
    ],
  },
  {
    id: 'gram-c2-register',
    cefr: 'C2',
    category: 'style',
    title: { ru: 'Свободный контроль регистра и стиля', uk: 'Вільний контроль регістру й стилю', en: 'Register Agility: Formal, Neutral & Idiomatic' },
    explanation: {
      ru: 'Уровень C2 — это не редкие архаизмы, а способность мгновенно подобрать точнейшую форму под собеседника: германские фразовые глаголы в живом разговоре (put off, look into) и латинские глаголы в аналитике (defer, scrutinise).',
      uk: 'Рівень C2 — уміння перемикатися між живою розмовною точністю й академічним стилем.',
      en: 'True C2 mastery is precision and agility: pairing Germanic phrasals in vivid speech with Latinate precision in formal briefs.',
    },
    formula: 'Casual (put off / find out) ↔ Neutral (delay / discover) ↔ Formal (defer / ascertain)',
    affirmative: 'We will ascertain the cause shortly. / Let’s figure out what broke.',
    negative: 'Avoid mixing slang ("vibe") inside legal or academic paragraphs.',
    question: 'Does the word choice match the audience and stakes?',
    examples: [
      { en: 'That plan fell flat.', ru: 'Разг.: Этот план провалился.', uk: 'Розм.: Цей план провалився.' },
      { en: 'The initiative failed to gain traction.', ru: 'Форм.: Инициатива не получила поддержки.', uk: 'Форм.: Ініціатива не набула підтримки.' },
    ],
    comparison: {
      ru: 'Слишком формальное письмо другу звучит отчуждённо; слишком разговорное в эссе теряет авторитет.',
      uk: 'Стильовий дисонанс знижує переконливість тексту.',
      en: 'Register clashes weaken trust even when grammar is technically spotless.',
    },
    exceptions: {
      ru: 'Один точный разговорный образ в конце формальной речи может стать сильной риторической паузой.',
      uk: 'Одна влучна метафора може оживити строгий виступ.',
      en: 'Strategic register shifts work brilliantly in journalism and keynote rhetoric.',
    },
    commonMistakes: [
      { wrong: 'Consequently, the project totally tanked, guys.', right: 'Consequently, the project failed to meet its benchmark.', note: { ru: 'Убирайте сленг из аналитических выводов.', uk: 'Прибирайте сленг з аналітики.', en: 'Eliminate register clashes inside formal summaries.' } },
    ],
    exercises: [
      { id: 'ex-reg-1', prompt: { ru: 'Какая замена лучше всего для фразы "look into the problem" в отчёте?', uk: 'Краща формальна заміна для "look into"?', en: 'Best formal equivalent for "look into"?' }, options: ['check out', 'peek at', 'investigate', 'hang on'], correctIndex: 2, explanation: { ru: 'investigate / scrutinise идеально подходят для отчёта.', uk: 'investigate — точний формальний еквівалент.', en: 'Latinate "investigate" fits executive reports cleanly.' } },
    ],
    quiz: [
      { id: 'qz-reg-1', prompt: { ru: 'Какое предложение держит единый формальный регистр?', uk: 'Де збережено єдиний формальний регістр?', en: 'Which sentence maintains consistent register?' }, options: ['The committee ditched the policy due to backlash.', 'The committee rescinded the policy amid substantial opposition.', 'The committee basically ghosted the proposal.', 'Per our findings, the draft is low-key messy.'], correctIndex: 1, explanation: { ru: 'rescinded ... amid substantial opposition — безупречный C2-стиль.', uk: 'Повна стилістична єдність у другому варіанті.', en: 'Every word shares the same authoritative formal register.' } },
    ],
  },
];
