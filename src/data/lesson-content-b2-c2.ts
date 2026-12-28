import type { UnitPedagogyPack } from '../contracts/models.ts';

export const PEDAGOGY_B2_C2: Record<string, UnitPedagogyPack> = {
  /* ===================== B2 ===================== */
  'b2-1': {
    contrasts: [
      { wrong: 'The report was accept yesterday.', right: 'The report was accepted yesterday.', note: { ru: 'Пассив всегда требует 3-ю форму (V3).', uk: 'Пасив завжди вимагає 3-тю форму (V3).', en: 'Always use the past participle (V3) in passive voice.' } },
    ],
    grammarChecks: [
      {
        id: 'b2-1-g1',
        prompt: { ru: 'Выберите точный пассивный залог (Use of English):', uk: 'Оберіть точний пасивний стан:', en: 'Pick the correct passive form:' },
        options: [
          'Accurate data is require for the audit.',
          'Accurate data is required for the audit.',
          'Accurate data are requiring for the audit.',
          'Accurate data required for the audit.',
        ],
        correctIndex: 1,
        explanation: { ru: 'data (неисчисляемое в деловом стиле) + is + V3 (required).', uk: 'is + V3 (required).', en: 'Use be + V3: is required.' },
      },
      {
        id: 'b2-1-g2',
        prompt: { ru: 'Закончите фразу: "The proposal ___ by the board last week."', uk: 'Завершіть: "The proposal ___ by the board last week."', en: 'Complete: "The proposal ___ by the board last week."' },
        options: ['approved', 'was approved', 'has approved', 'is approve'],
        correctIndex: 1,
        explanation: { ru: 'Подлежащее само себя не одобряет, плюс last week → was approved.', uk: 'Пасив у минулому часі → was approved.', en: 'Past simple passive: was approved.' },
      },
    ],
    clozeItems: [
      {
        id: 'b2-1-c1',
        before: 'Every rushed policy change can carry a serious',
        after: 'for customers.',
        answer: 'consequence',
        options: ['consequence', 'receipt', 'discount', 'weather'],
        translation: { ru: 'Любое поспешное изменение может нести серьёзное последствие.', uk: 'Кожна поспішна зміна може мати серйозний наслідок.', en: 'Cause and consequence.' },
        explanation: { ru: 'consequence = последствие решения.', uk: 'consequence = наслідок рішення.', en: 'Consequence fits the formal slot.' },
      },
    ],
    errorFixes: [
      {
        id: 'b2-1-e1',
        brokenSentence: 'She tried to persuade him signing the revised draft.',
        options: [
          'She tried to persuade him to sign the revised draft.',
          'She tried to persuade him sign the revised draft.',
          'She tried persuading him at signing the revised draft.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Структура: persuade someone TO DO something.', uk: 'Структура: persuade someone TO DO something.', en: 'Follow persuade + object with to-infinitive.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'b2-1-u1',
        plainSentence: 'People saw a big result after the update.',
        goalLabel: { ru: 'Поднять до уровня B2 / эссе', uk: 'Підняти до рівня B2 / есе', en: 'Upgrade to B2 analytical tone' },
        options: [
          'A significant improvement was observed after the update.',
          'Everybody thought the update was really cool.',
          'The update made stuff better fast.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Пассив «was observed» + прилагательное «significant» звучат точно и по-деловому.', uk: 'Пасив «was observed» + «significant» звучать точно.', en: 'Passive + significant elevates formality naturally.' },
      },
    ],
    reading: {
      title: { ru: 'Сила точных цифр', uk: 'Сила точних цифр', en: 'Why Precision Persuades' },
      passageEn: 'When teams debate a significant shift, vague enthusiasm rarely persuades skeptics. Proposals are far more likely to be accepted when accurate evidence is presented alongside every expected consequence.',
      question: {
        id: 'b2-1-r1',
        prompt: { ru: 'Что повышает шанс одобрения предложения?', uk: 'Що підвищує шанс схвалення пропозиції?', en: 'What makes a proposal more likely to be accepted?' },
        options: ['Vague enthusiasm', 'Accurate evidence and consequences', 'Shorter slogans', 'Loud arguments'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «when accurate evidence is presented alongside every expected consequence».', uk: 'У тексті: «accurate evidence ... alongside every expected consequence».', en: 'Accurate evidence paired with clear consequences.' },
      },
    },
    buildSentence: 'The proposal was accepted after review.',
    speakingTarget: 'Accurate evidence persuades far better than vague claims.',
    writingAnswer: 'significant',
  },
  'b2-2': {
    contrasts: [
      { wrong: 'If we would test earlier, we saved money.', right: 'If we had tested earlier, we would have saved money.', note: { ru: 'В if-clause 3rd Cond. нужен Past Perfect, would — только в результате.', uk: 'В if-clause потрібен Past Perfect, would — у результаті.', en: 'Use had + V3 in the if-clause, would have + V3 in result.' } },
    ],
    grammarChecks: [
      {
        id: 'b2-2-g1',
        prompt: { ru: 'Выберите правильный Third Conditional:', uk: 'Оберіть правильний Third Conditional:', en: 'Select the accurate Third Conditional:' },
        options: [
          'If they negotiated earlier, they would have caught it.',
          'If they had negotiated earlier, they would have caught the drawback.',
          'If they would negotiate earlier, they had caught it.',
          'If they have negotiated earlier, they would catch it.',
        ],
        correctIndex: 1,
        explanation: { ru: 'Классика: If + had + V3, would have + V3.', uk: 'If + had + V3, would have + V3.', en: 'Third conditional links unreal past cause and past result.' },
      },
    ],
    clozeItems: [
      {
        id: 'b2-2-c1',
        before: 'One clear',
        after: 'of that model is its slower setup.',
        answer: 'drawback',
        options: ['drawback', 'approach', 'schedule', 'receipt'],
        translation: { ru: 'Один явный недостаток этой модели — долгая настройка.', uk: 'Один явний недолік цієї моделі — довге налаштування.', en: 'Weighing downsides.' },
        explanation: { ru: 'drawback = минус, слабая сторона.', uk: 'drawback = недолік, слабка сторона.', en: 'Drawback means disadvantage.' },
      },
    ],
    errorFixes: [
      {
        id: 'b2-2-e1',
        brokenSentence: 'Had I knew about the delay, I would have rebooked.',
        options: [
          'Had I known about the delay, I would have rebooked.',
          'Have I knew about the delay, I would have rebooked.',
          'Had I knowing about the delay, I would rebook.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Инверсия 3rd Conditional использует V3: Had I KNOWN.', uk: 'Інверсія потребує V3: Had I KNOWN.', en: 'Past participle known is required.' },
      },
    ],
    reading: {
      title: { ru: 'Искусство компромисса', uk: 'Мистецтво компромісу', en: 'Negotiating Trade-Offs' },
      passageEn: 'Every efficient negotiation starts with honesty about trade-offs. If a supplier admits one drawback early, both sides can adjust their approach instead of arguing after the contract is signed.',
      question: {
        id: 'b2-2-r1',
        prompt: { ru: 'Что помогает сторонам избежать споров после подписания?', uk: 'Що допомагає уникнути суперечок після підписання?', en: 'What prevents disputes after signing?' },
        options: ['Ignoring risks', 'Admitting drawbacks early', 'Lowering prices secretly', 'Delaying emails'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «If a supplier admits one drawback early...».', uk: 'У тексті: «admits one drawback early».', en: 'Early honesty about drawbacks.' },
      },
    },
    buildSentence: 'If we negotiated earlier we would save time.',
    speakingTarget: 'An efficient approach addresses every drawback upfront.',
    writingAnswer: 'negotiate',
  },
  'b2-3': {
    contrasts: [
      { wrong: 'I look forward to meet you.', right: 'I look forward to meeting you.', note: { ru: 'Здесь to — предлог, поэтому далее V-ing!', uk: 'Тут to — прийменник, тому далі V-ing!', en: 'To is a preposition here → meeting.' } },
    ],
    grammarChecks: [
      {
        id: 'b2-3-g1',
        prompt: { ru: 'Ловушка НМТ: "She looks forward to ___ the score."', uk: 'Пастка НМТ: "She looks forward to ___ the score."', en: 'Exam trap: "She looks forward to ___ the score."' },
        options: ['see', 'seeing', 'saw', 'seen'],
        correctIndex: 1,
        explanation: { ru: 'После look forward to всегда идёт герундий (-ing).', uk: 'Після look forward to завжди йде -ing.', en: 'Use verb-ing after look forward to.' },
      },
    ],
    clozeItems: [
      {
        id: 'b2-3-c1',
        before: 'Visual examples help',
        after: 'long-term memory recall.',
        answer: 'enhance',
        options: ['enhance', 'put off', 'avoid', 'borrow'],
        translation: { ru: 'Визуальные примеры усиливают долговременное запоминание.', uk: 'Візуальні приклади посилюють запам’ятовування.', en: 'Boosting retention.' },
        explanation: { ru: 'enhance recall = усиливать, улучшать память.', uk: 'enhance recall = покращувати пам’ять.', en: 'Enhance collocates with recall and quality.' },
      },
    ],
    errorFixes: [
      {
        id: 'b2-3-e1',
        brokenSentence: 'We must stop to put off revising tough grammar rules.',
        options: [
          'We must stop putting off revising tough grammar rules.',
          'We must stop put off revising tough grammar rules.',
          'We must stop putting off to revise tough grammar rules.',
        ],
        correctIndex: 0,
        explanation: { ru: 'stop + V-ing = прекратить привычку (putting off).', uk: 'stop + V-ing = припинити звичку.', en: 'Stop putting off means cease delaying.' },
      },
    ],
    reading: {
      title: { ru: 'Почему прокрастинация ломает план', uk: 'Чому прокрастинація ламає план', en: 'Stop Putting It Off' },
      passageEn: 'Most exam candidates put off the hardest reading passages until the final week. Yet when they come up with a calm daily routine, practice enhances accuracy far faster than late-night cramming.',
      question: {
        id: 'b2-3-r1',
        prompt: { ru: 'Что, по тексту, повышает точность быстрее зубрёжки?', uk: 'Що підвищує точність швидше за зубріння?', en: 'What boosts accuracy faster than cramming?' },
        options: ['Skipping hard texts', 'A calm daily routine', 'Guessing quickly', 'Reading only notes'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «a calm daily routine ... enhances accuracy».', uk: 'У тексті: «a calm daily routine ... enhances accuracy».', en: 'A calm daily routine.' },
      },
    },
    buildSentence: 'I look forward to seeing your results.',
    speakingTarget: 'Do not put off practice; small routines enhance recall.',
    writingAnswer: 'enhance',
  },
  'b2-4': {
    contrasts: [
      { wrong: 'Despite of the rain, we went out.', right: 'Despite the rain, we went out.', note: { ru: 'Despite используется БЕЗ of.', uk: 'Despite вживається БЕЗ of.', en: 'Never add of after despite.' } },
    ],
    grammarChecks: [
      {
        id: 'b2-4-g1',
        prompt: { ru: 'Выберите правильную связку контраста:', uk: 'Оберіть правильну зв’язку контрасту:', en: 'Pick the correct contrast linker:' },
        options: [
          'Despite of tight timing, he smiled.',
          'Despite tight timing, he smiled.',
          'Regardless tight timing, he smiled.',
          'Although tight timing, he smiled.',
        ],
        correctIndex: 1,
        explanation: { ru: 'despite + существительное (без of); regardless + OF + существительное.', uk: 'despite — без of; regardless — з of.', en: 'Despite takes no of; regardless requires of.' },
      },
    ],
    clozeItems: [
      {
        id: 'b2-4-c1',
        before: 'Everyone can improve',
        after: 'their starting level.',
        answer: 'regardless of',
        options: ['regardless of', 'despite of', 'look forward', 'put off'],
        translation: { ru: 'Каждый может вырасти независимо от стартового уровня.', uk: 'Кожен може зрости незалежно від стартового рівня.', en: 'Inclusive growth.' },
        explanation: { ru: 'regardless of = независимо от.', uk: 'regardless of = незалежно від.', en: 'Correct preposition pair.' },
      },
    ],
    errorFixes: [
      {
        id: 'b2-4-e1',
        brokenSentence: 'Despite of feeling nervous, she cracked a joke to break the ice.',
        options: [
          'Despite feeling nervous, she cracked a joke to break the ice.',
          'Despite to feel nervous, she cracked a joke to break the ice.',
          'In spite feeling nervous, she cracked a joke to break the ice.',
        ],
        correctIndex: 0,
        explanation: { ru: 'После despite сразу идёт герундий feeling — без of.', uk: 'Після despite одразу йде feeling — без of.', en: 'Drop of after despite.' },
      },
    ],
    reading: {
      title: { ru: 'Как разрядить обстановку', uk: 'Як розрядити обстановку', en: 'Breaking the Ice' },
      passageEn: 'Joining an international team feels awkward at first, regardless of your fluency. Once in a while, a warm question or light joke can break the ice — making tough discussions a piece of cake later on.',
      question: {
        id: 'b2-4-r1',
        prompt: { ru: 'Что помогает снять неловкость в новой команде?', uk: 'Що допомагає зняти ніяковість у новій команді?', en: 'What eases tension in a new team?' },
        options: ['Speaking louder', 'A warm question or light joke', 'Avoiding meetings', 'Sending long memos'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «a warm question or light joke can break the ice».', uk: 'У тексті: «a warm question or light joke».', en: 'A warm question or light joke.' },
      },
    },
    buildSentence: 'Everyone joins regardless of starting level.',
    speakingTarget: 'A warm question helps break the ice immediately.',
    writingAnswer: 'regardless of',
  },

  /* ===================== C1 ===================== */
  'c1-1': {
    contrasts: [
      { wrong: 'Rarely we see such coherent analysis.', right: 'Rarely do we see such coherent analysis.', note: { ru: 'После fronted Rarely ставим вспомогательный глагол перед подлежащим.', uk: 'Після Rarely допоміжне дієслово йде перед підметом.', en: 'Fronted negative adverbs invert auxiliary and subject.' } },
      { wrong: 'Not only she passed, she excelled.', right: 'Not only did she pass, she excelled.', note: { ru: 'Инверсия обязательна в первой части (did she pass).', uk: 'Інверсія обов’язкова в першій частині.', en: 'Invert the first clause after Not only.' } },
    ],
    grammarChecks: [
      {
        id: 'c1-1-g1',
        prompt: { ru: 'Выберите безупречную инверсию уровня C1:', uk: 'Оберіть бездоганну інверсію рівня C1:', en: 'Pick the accurate C1 inversion:' },
        options: [
          'Seldom such a comprehensive study appears.',
          'Seldom does such a comprehensive study appear.',
          'Seldom did such a comprehensive study appeared.',
          'Seldom such a comprehensive study does appear.',
        ],
        correctIndex: 1,
        explanation: { ru: 'Seldom + does + subject + base verb (appear).', uk: 'Seldom + does + підмет + базове дієслово.', en: 'Auxiliary does precedes the subject; main verb stays bare.' },
      },
      {
        id: 'c1-1-g2',
        prompt: { ru: 'Что означает "ambiguous wording" в контракте?', uk: 'Що означає "ambiguous wording" у контракті?', en: 'What does "ambiguous wording" imply?' },
        options: ['Extremely brief', 'Open to more than one interpretation', 'Legally invalidated', 'Translated twice'],
        correctIndex: 1,
        explanation: { ru: 'ambiguous = допускающий двоякое толкование.', uk: 'ambiguous = такий, що має двояке тлумачення.', en: 'Ambiguous means unclear or open to multiple readings.' },
      },
    ],
    clozeItems: [
      {
        id: 'c1-1-c1',
        before: 'Independent editors',
        after: 'every statistical footnote before publication.',
        answer: 'scrutinise',
        options: ['scrutinise', 'deteriorate', 'alleviate', 'borrow'],
        translation: { ru: 'Независимые редакторы тщательно проверяют каждую сноску.', uk: 'Незалежні редактори ретельно перевіряють кожну примітку.', en: 'Critical verification.' },
        explanation: { ru: 'scrutinise = подвергать пристальному разбору.', uk: 'scrutinise = піддавати ретельній перевірці.', en: 'Scrutinise fits rigorous editorial review.' },
      },
    ],
    errorFixes: [
      {
        id: 'c1-1-e1',
        brokenSentence: 'Never before I have encountered such a coherent critique.',
        options: [
          'Never before have I encountered such a coherent critique.',
          'Never before I encountered such a coherent critique.',
          'Never before did I encountered such a coherent critique.',
        ],
        correctIndex: 0,
        explanation: { ru: 'После Never before вспомогательный have переносится перед I.', uk: 'Після Never before have ставиться перед I.', en: 'Invert have and I after Never before.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c1-1-u1',
        plainSentence: 'You almost never see a report this clear and complete.',
        goalLabel: { ru: 'Апгрейд B1 → C1 (Инверсия)', uk: 'Апгрейд B1 → C1 (Інверсія)', en: 'Upgrade B1 → C1 (Inversion)' },
        options: [
          'Rarely does one encounter such a comprehensive and coherent report.',
          'Almost nobody ever sees a report that is so nice and clear.',
          'It is super rare to find a really full report like this.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Инверсия «Rarely does one encounter» + пара «comprehensive and coherent» дают настоящий академический C1.', uk: 'Інверсія + «comprehensive and coherent» дають точний C1.', en: 'Inversion paired with precise C1 adjectives achieves executive clarity.' },
      },
    ],
    reading: {
      title: { ru: 'Почему ясность побеждает объём', uk: 'Чому ясність перемагає обсяг', en: 'Coherence Over Volume' },
      passageEn: 'Rarely do lengthy policy briefs fail for lack of data; more often, ambiguous framing obscures the core thesis. When analysts scrutinise their own assumptions first, a truly comprehensive yet coherent recommendation emerges.',
      question: {
        id: 'c1-1-r1',
        prompt: { ru: 'Из-за чего, по автору, чаще всего страдают длинные аналитические записки?', uk: 'Через що найчастіше страждають довгі записки?', en: 'Why do lengthy briefs most often fail?' },
        options: ['Too few charts', 'Ambiguous framing obscuring the thesis', 'Missing references', 'Informal fonts'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «ambiguous framing obscures the core thesis».', uk: 'У тексті: «ambiguous framing obscures the core thesis».', en: 'Ambiguous framing hides the core thesis.' },
      },
    },
    buildSentence: 'Rarely do we witness such coherent synthesis.',
    speakingTarget: 'Not only did she scrutinise the figures, she caught an ambiguous clause.',
    writingAnswer: 'scrutinise',
  },
  'c1-2': {
    contrasts: [
      { wrong: 'If we had verified data, there wouldn’t have been a problem now.', right: 'If we had verified the data, the discrepancy wouldn’t exist now.', note: { ru: 'Смешанное условное: прошлая причина → результат СЕЙЧАС (wouldn’t + V).', uk: 'Минула причина → теперішній результат.', en: 'Link past Perfect condition to present would + base verb.' } },
    ],
    grammarChecks: [
      {
        id: 'c1-2-g1',
        prompt: { ru: 'Выберите точное смешанное условное (прошлое → настоящее):', uk: 'Оберіть змішане умовне (минуле → теперішнє):', en: 'Choose the accurate mixed conditional:' },
        options: [
          'If they had checked the audit, we would be aligned now.',
          'If they checked the audit, we would have been aligned now.',
          'If they had checked the audit, we would have align now.',
          'If they would check the audit, we are aligned now.',
        ],
        correctIndex: 0,
        explanation: { ru: 'had checked (прошлое) → would be now (настоящее состояние).', uk: 'had checked → would be now.', en: 'Past perfect cause leads to present conditional state.' },
      },
    ],
    clozeItems: [
      {
        id: 'c1-2-c1',
        before: 'After rigorous debate, the board finally reached a',
        after: 'on the timeline.',
        answer: 'consensus',
        options: ['consensus', 'discrepancy', 'setback', 'paradox'],
        translation: { ru: 'После строгих дебатов совет достиг консенсуса по срокам.', uk: 'Після дебатів рада досягла консенсусу щодо термінів.', en: 'Collective agreement.' },
        explanation: { ru: 'reach a consensus = прийти к общему согласию.', uk: 'reach a consensus = досягти спільної згоди.', en: 'Consensus collocates with reach.' },
      },
    ],
    errorFixes: [
      {
        id: 'c1-2-e1',
        brokenSentence: 'Early backups help mitigate out severe operational risks.',
        options: [
          'Early backups help mitigate severe operational risks.',
          'Early backups help mitigate to severe operational risks.',
          'Early backups help mitigating severe operational risks.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Глагол mitigate переходный — предлог out/to не нужен.', uk: 'Дієслово mitigate не потребує прийменника.', en: 'Mitigate takes a direct object with no preposition.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c1-2-u1',
        plainSentence: 'The numbers did not match, and we need proof before agreeing.',
        goalLabel: { ru: 'Деловой бриф C1', uk: 'Діловий бриф C1', en: 'Upgrade to Executive C1' },
        options: [
          'Given the discrepancy in the figures, we require empirical verification before reaching consensus.',
          'The math looks weird, so show us real facts first.',
          'Let us wait because the numbers are a bit different right now.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Точная терминология (discrepancy, empirical verification, consensus) убирает размытость.', uk: 'Точна лексика прибирає розмитість.', en: 'Dense nominal phrasing communicates precision quickly.' },
      },
    ],
    reading: {
      title: { ru: 'Устойчивость решений', uk: 'Стійкість рішень', en: 'Empirical Governance' },
      passageEn: 'Every ambitious initiative carries inherent uncertainty. If leaders had dismissed the early discrepancy in user retention, consensus would remain fragile now. Basing trade-offs on empirical metrics mitigates downside risk quietly.',
      question: {
        id: 'c1-2-r1',
        prompt: { ru: 'Что смягчает риски согласно отрывку?', uk: 'Що пом’якшує ризики згідно з уривком?', en: 'What mitigates downside risk?' },
        options: ['Faster announcements', 'Basing trade-offs on empirical metrics', 'Avoiding debate', 'Ignoring retention'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «Basing trade-offs on empirical metrics mitigates downside risk».', uk: 'У тексті: «empirical metrics mitigates downside risk».', en: 'Empirical metrics guide sound trade-offs.' },
      },
    },
    buildSentence: 'Early planning mitigates inherent operational risk.',
    speakingTarget: 'Empirical data helped resolve the discrepancy and reach consensus.',
    writingAnswer: 'consensus',
  },
  'c1-3': {
    contrasts: [
      { wrong: 'This proves 100% that bans always fail.', right: 'This evidence arguably undermines the case for outright bans.', note: { ru: 'Хеджирование (arguably, tends to) — признак зрелого академического стиля C1.', uk: 'Хеджування — ознака зрілого академічного стилю C1.', en: 'Measured hedging signals nuanced C1 authority.' } },
    ],
    grammarChecks: [
      {
        id: 'c1-3-g1',
        prompt: { ru: 'Какая формулировка лучше всего отражает академическое хеджирование?', uk: 'Яке формулювання найкраще передає хеджування?', en: 'Which option demonstrates academic hedging?' },
        options: [
          'This completely destroys every argument forever.',
          'The findings arguably undermine arbitrary policy targets.',
          'Arbitrary rules are definitely totally bad.',
          'Nobody can ever like this policy.',
        ],
        correctIndex: 1,
        explanation: { ru: 'Наречие arguably смягчает тезис, оставляя его сильным и корректным.', uk: 'arguably пом’якшує тезу, зберігаючи точність.', en: 'Arguably qualifies strong claims accurately.' },
      },
    ],
    clozeItems: [
      {
        id: 'c1-3-c1',
        before: 'Journalists must',
        after: 'serious allegations with independent sources.',
        answer: 'substantiate',
        options: ['substantiate', 'undermine', 'obfuscate', 'abandon'],
        translation: { ru: 'Журналисты обязаны подтверждать серьёзные обвинения источниками.', uk: 'Журналісти зобов’язані підтверджувати серйозні звинувачення.', en: 'Evidence standards.' },
        explanation: { ru: 'substantiate = обосновывать фактами.', uk: 'substantiate = обґрунтовувати фактами.', en: 'Substantiate means back up with evidence.' },
      },
    ],
    errorFixes: [
      {
        id: 'c1-3-e1',
        brokenSentence: 'Setting arbitrary quotas appear to undermine long-term trust.',
        options: [
          'Setting arbitrary quotas appears to undermine long-term trust.',
          'Setting arbitrary quotas are appearing undermine trust.',
          'Setting arbitrary quotas appear undermining trust.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Подлежащее — герундий «Setting» (ед. число) → appears.', uk: 'Підмет — герундій «Setting» → appears.', en: 'Singular gerund subject takes appears.' },
      },
    ],
    reading: {
      title: { ru: 'Цена произвольных метрик', uk: 'Ціна довільних метрик', en: 'The Trap of Arbitrary Targets' },
      passageEn: 'Goodhart’s paradox warns that once an arbitrary metric becomes a target, it tends to undermine genuine progress. Only rigorous review can substantiate whether learners are mastering concepts or merely chasing superficial streaks.',
      question: {
        id: 'c1-3-r1',
        prompt: { ru: 'К чему предупреждает прийти парадокс Гудхарта?', uk: 'До чого призводить парадокс Гудхарта?', en: 'What risk does Goodhart’s paradox highlight?' },
        options: ['Slower internet speeds', 'Arbitrary targets undermining real progress', 'Shorter lessons', 'Too few flashcards'],
        correctIndex: 1,
        explanation: { ru: 'Произвольные метрики начинают подрывать реальное обучение.', uk: 'Довільні метрики починають підривати реальне навчання.', en: 'Chasing arbitrary metrics distorts authentic mastery.' },
      },
    },
    buildSentence: 'Rigorous evidence must substantiate every claim.',
    speakingTarget: 'Arbitrary targets arguably undermine sustainable motivation.',
    writingAnswer: 'substantiate',
  },
  'c1-4': {
    contrasts: [
      { wrong: 'It is vital that he updates the plan.', right: 'It is vital that he update the plan.', note: { ru: 'Subjunctive: после vital/essential/insist идёт чистый глагол без -s.', uk: 'Після vital/essential/insist йде чисте дієслово без -s.', en: 'Mandative subjunctive drops -s.' } },
    ],
    grammarChecks: [
      {
        id: 'c1-4-g1',
        prompt: { ru: 'Формальное сослагательное (Subjunctive C1):', uk: 'Формальний умовний спосіб (Subjunctive C1):', en: 'Pick the formal subjunctive sentence:' },
        options: [
          'It is essential that the pilot remains viable.',
          'It is essential that the pilot remain viable.',
          'It is essential that the pilot remaining viable.',
          'It is essential the pilot to remain viable.',
        ],
        correctIndex: 1,
        explanation: { ru: 'В строгом C1 после It is essential that употребляется базовая форма remain.', uk: 'Після It is essential that вживається базова форма remain.', en: 'Bare infinitive remain signals formal subjunctive.' },
      },
    ],
    clozeItems: [
      {
        id: 'c1-4-c1',
        before: 'Running a small prototype first is far more',
        after: 'than rebuilding everything.',
        answer: 'feasible',
        options: ['feasible', 'arbitrary', 'ephemeral', 'reluctant'],
        translation: { ru: 'Запустить небольшой прототип куда реалистичнее.', uk: 'Запустити невеликий прототип значно реалістичніше.', en: 'Practical feasibility.' },
        explanation: { ru: 'feasible = практически осуществимый.', uk: 'feasible = практично здійсненний.', en: 'Feasible describes realistic execution.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c1-4-u1',
        plainSentence: 'This idea is really rare and we should make sure it works in real life.',
        goalLabel: { ru: 'Дипломатичный C1', uk: 'Дипломатичний C1', en: 'Upgrade to Diplomatic C1' },
        options: [
          'Given this unprecedented shift, it is vital that the strategy remain both pragmatic and viable.',
          'Since this thing is new, we totally have to keep it real.',
          'The plan is rare, so let us try our best not to mess it up.',
        ],
        correctIndex: 0,
        explanation: { ru: 'unprecedented + subjunctive remain + pragmatic and viable.', uk: 'Точний дипломатичний стиль без розмовних штампів.', en: 'Pairs unprecedented framing with subjunctive formality.' },
      },
    ],
    reading: {
      title: { ru: 'Прагматизм важнее идеала', uk: 'Прагматизм важливіший за ідеал', en: 'Pragmatic Ambition' },
      passageEn: 'In unprecedented circumstances, ambitious goals must still stay feasible. Diplomatic teams insist that every roadmap remain viable under constraint — rejecting shortcuts while adapting calmly to reality.',
      question: {
        id: 'c1-4-r1',
        prompt: { ru: 'На чём настаивают дипломатичные команды?', uk: 'На чому наполягають дипломатичні команди?', en: 'What do diplomatic teams insist on?' },
        options: ['Ignoring constraints', 'Keeping every roadmap viable under constraint', 'Cutting corners early', 'Freezing all change'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «every roadmap remain viable under constraint».', uk: 'У тексті: «remain viable under constraint».', en: 'Maintaining viability despite real-world constraints.' },
      },
    },
    buildSentence: 'It is essential that the strategy remain viable.',
    speakingTarget: 'We recommend a pragmatic, feasible rollout under current constraints.',
    writingAnswer: 'feasible',
  },

  /* ===================== C2 ===================== */
  'c2-1': {
    contrasts: [
      { wrong: 'Nuance matters most to eloquent speakers.', right: 'What distinguishes eloquent speakers is nuance.', note: { ru: 'What-cleft выносит главный фокус в финал фразы для ритма и силы.', uk: 'What-cleft виносить головний фокус у фінал.', en: 'What-clefts spotlight the decisive noun cleanly.' } },
    ],
    grammarChecks: [
      {
        id: 'c2-1-g1',
        prompt: { ru: 'Какое предложение точнее использует What-cleft для акцента?', uk: 'Яке речення точніше використовує What-cleft?', en: 'Pick the sharpest rhetorical What-cleft:' },
        options: [
          'What elevates eloquent prose is restraint, not volume.',
          'What elevates eloquent prose are restraint, not volume.',
          'That elevates eloquent prose is restraint.',
          'Which elevates eloquent prose is restraint.',
        ],
        correctIndex: 0,
        explanation: { ru: 'What-clause выступает как единственное число → глагол is.', uk: 'What-clause узгоджується з одниною → is.', en: 'What-cleft clauses govern singular is.' },
      },
    ],
    clozeItems: [
      {
        id: 'c2-1-c1',
        before: 'Digital hype is notoriously',
        after: '; craft endures.',
        answer: 'ephemeral',
        options: ['ephemeral', 'ubiquitous', 'meticulous', 'cogent'],
        translation: { ru: 'Цифровой хайп печально известен своей мимолётностью; мастерство остаётся.', uk: 'Цифровий хайп швидкоплинний; майстерність лишається.', en: 'Contrasting fleeting vs lasting.' },
        explanation: { ru: 'ephemeral = недолговечный, мимолётный (прямой контраст к endures).', uk: 'ephemeral = недовговічний, швидкоплинний.', en: 'Ephemeral directly contrasts with endures.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c2-1-u1',
        plainSentence: 'Notifications are everywhere now, so real focus matters a lot.',
        goalLabel: { ru: 'Эссеистический C2 (Cleft)', uk: 'Есеїстичний C2 (Cleft)', en: 'Upgrade to Literary C2' },
        options: [
          'In an age of ubiquitous distraction, what lends thought lasting clarity is sensitivity to nuance.',
          'Phones ping everywhere today so focusing is pretty important.',
          'Because alerts are all over the place, pay attention closely.',
        ],
        correctIndex: 0,
        explanation: { ru: 'ubiquitous + What-cleft + nuance создают чистый ритм C2.', uk: 'Виразний ритм і точна лексика C2.', en: 'Pairs ubiquitous with a balanced What-cleft.' },
      },
    ],
    reading: {
      title: { ru: 'Архитектура точного слова', uk: 'Архітектура точного слова', en: 'The Craft of Restraint' },
      passageEn: 'Amid ubiquitous noise and ephemeral slogans, what truly commands attention is quiet precision. Eloquent writers know that every word carries an unspoken nuance — and know precisely when to stop.',
      question: {
        id: 'c2-1-r1',
        prompt: { ru: 'Что по-настоящему удерживает внимание среди шума?', uk: 'Що справді утримує увагу серед шуму?', en: 'What genuinely commands attention amid noise?' },
        options: ['Louder slogans', 'Quiet precision', 'Frequent alerts', 'Longer paragraphs'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «what truly commands attention is quiet precision».', uk: 'У тексті: «quiet precision».', en: 'Quiet precision.' },
      },
    },
    buildSentence: 'What distinguishes eloquent prose is restraint.',
    speakingTarget: 'In an era of ubiquitous alerts, nuance matters more than volume.',
    writingAnswer: 'ephemeral',
  },
  'c2-2': {
    contrasts: [
      { wrong: 'After they had corroborated the facts, the committee issued a statement.', right: 'Having corroborated the facts, the committee issued a statement.', note: { ru: 'Причастный оборот сжимает лишние слова без потери логики.', uk: 'Дієприкметниковий зворот стисло передає послідовність.', en: 'Having + V3 condenses sequential clauses gracefully.' } },
    ],
    grammarChecks: [
      {
        id: 'c2-2-g1',
        prompt: { ru: 'Выберите стилистически безупречный оборот C2:', uk: 'Оберіть бездоганний зворот C2:', en: 'Pick the clean C2 participle clause:' },
        options: [
          'Having corroborated the evidence, the panel dismissed the rumor.',
          'Having corroborate the evidence, the panel dismissed the rumor.',
          'Corroborating having the evidence, the panel dismissed the rumor.',
          'Being corroborated the evidence, the panel dismissed it.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Формула: Having + V3 (corroborated) + активное подлежащее.', uk: 'Формула: Having + V3 + підмет.', en: 'Active perfect participle uses Having + past participle.' },
      },
    ],
    clozeItems: [
      {
        id: 'c2-2-c1',
        before: 'Her',
        after: 'remark neither confirmed nor ruled out a merger.',
        answer: 'equivocal',
        options: ['equivocal', 'laconic', 'tenacious', 'magnanimous'],
        translation: { ru: 'Её уклончивая ремарка не подтвердила и не исключила слияние.', uk: 'Її ухильна ремарка нічого не підтвердила й не виключила.', en: 'Calculated ambiguity.' },
        explanation: { ru: 'equivocal = намеренно уклончивый, двусмысленный.', uk: 'equivocal = навмисно ухильний.', en: 'Equivocal means deliberately vague.' },
      },
    ],
    errorFixes: [
      {
        id: 'c2-2-e1',
        brokenSentence: 'Having scrutinized the file, the ostensible motive became clear to everyone.',
        options: [
          'Having scrutinized the file, the editors saw through the ostensible motive.',
          'Having scrutinized the file, the motive seemed clear.',
          'Scrutinizing the file, the motive vanished.',
        ],
        correctIndex: 0,
        explanation: { ru: '«Dangling participle»: подлежащее главной части обязано совпадать с тем, кто изучал файл (the editors!).', uk: 'Виправлено висячий дієприкметниковий зворот: вивчали файл редактори.', en: 'Avoid dangling participles — the subject must perform the scrutinizing.' },
      },
    ],
    reading: {
      title: { ru: 'За гранью заявленного мотива', uk: 'За межею заявленого мотиву', en: 'Beyond the Ostensible Claim' },
      passageEn: 'A perspicacious reader seldom settles for a spokesperson’s ostensible motive. Having corroborated independent accounts, critics often discover that equivocal phrasing conceals far sharper disagreements beneath the surface.',
      question: {
        id: 'c2-2-r1',
        prompt: { ru: 'Что часто скрывается за уклончивыми формулировками?', uk: 'Що часто ховається за ухильними формулюваннями?', en: 'What often hides behind equivocal phrasing?' },
        options: ['Full agreement', 'Sharper underlying disagreements', 'Typographical errors', 'Technical manuals'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «conceals far sharper disagreements beneath the surface».', uk: 'У тексті: «sharper disagreements beneath the surface».', en: 'Sharper disagreements beneath the surface.' },
      },
    },
    buildSentence: 'Having corroborated the claims editors published.',
    speakingTarget: 'A perspicacious critic questions every ostensible motive.',
    writingAnswer: 'equivocal',
  },
  'c2-3': {
    contrasts: [
      { wrong: 'Little they realized how deeply jargon obfuscated the truth.', right: 'Little did they realize how deeply jargon obfuscated the truth.', note: { ru: 'После Little в начале обязательна инверсия did they realize.', uk: 'Після Little на початку обов’язкова інверсія.', en: 'Fronted Little triggers auxiliary inversion.' } },
    ],
    grammarChecks: [
      {
        id: 'c2-3-g1',
        prompt: { ru: 'Что означает стилистический приём litotes «a not inconsiderable achievement»?', uk: 'Що означає прийом litotes «a not inconsiderable achievement»?', en: 'What does the litotes "not inconsiderable" convey?' },
        options: ['Completely negligible', 'Notably substantial (understated)', 'Accidentally flawed', 'Impossible to measure'],
        correctIndex: 1,
        explanation: { ru: 'Litotes усиливает смысл через сдержанное двойное отрицание.', uk: 'Litotes посилює зміст через стримане подвійне заперечення.', en: 'Deliberate understatement meaning genuinely significant.' },
      },
    ],
    clozeItems: [
      {
        id: 'c2-3-c1',
        before: 'Excessive jargon tends to',
        after: 'the issue instead of clarifying it.',
        answer: 'obfuscate',
        options: ['obfuscate', 'corroborate', 'alleviate', 'distinguish'],
        translation: { ru: 'Избыточный жаргон скорее запутывает суть, чем проясняет.', uk: 'Надмірний жаргон радше заплутує, ніж прояснює.', en: 'Clarity vs obfuscation.' },
        explanation: { ru: 'obfuscate = намеренно или случайно затуманивать смысл.', uk: 'obfuscate = затуманювати сенс.', en: 'Obfuscate directly opposes clarifying.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c2-3-u1',
        plainSentence: 'People pretend you can only pick speed or quality, which makes the argument simple.',
        goalLabel: { ru: 'Критический стиль C2', uk: 'Критичний стиль C2', en: 'Upgrade to Critical C2' },
        options: [
          'The salient flaw lies in a false dichotomy between speed and rigor, which only obfuscates cogent judgment.',
          'Saying speed versus quality is pretty unfair and confusing.',
          'Picking just fast or good makes thinking way too basic.',
        ],
        correctIndex: 0,
        explanation: { ru: 'salient + dichotomy + obfuscates + cogent формируют эталонную аналитику C2.', uk: 'Влучна дикція аналітичної прози C2.', en: 'Sharp C2 lexis replaces vague phrasing effortlessly.' },
      },
    ],
    reading: {
      title: { ru: 'Ловушка ложного выбора', uk: 'Пастка хибного вибору', en: 'Dissolving False Dichotomies' },
      passageEn: 'Little do hurried commentators notice how often a convenient dichotomy replaces cogent analysis. The salient mark of mastery is cutting through rhetoric that obfuscates rather than illuminates real trade-offs.',
      question: {
        id: 'c2-3-r1',
        prompt: { ru: 'В чём главный признак мастерства по автору?', uk: 'У чому головна ознака майстерності?', en: 'What is the salient mark of mastery?' },
        options: ['Using dense jargon', 'Cutting through rhetoric that obfuscates', 'Favoring polar extremes', 'Avoiding trade-offs'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «cutting through rhetoric that obfuscates rather than illuminates».', uk: 'У тексті: «cutting through rhetoric that obfuscates».', en: 'Seeing cleanly through obfuscating rhetoric.' },
      },
    },
    buildSentence: 'Excessive jargon tends to obfuscate the dichotomy.',
    speakingTarget: 'The salient flaw rests in that false dichotomy.',
    writingAnswer: 'dichotomy',
  },
  'c2-4': {
    contrasts: [
      { wrong: 'He spoke very briefly and clearly, which made change happen.', right: 'His laconic verdict proved a catalyst for change.', note: { ru: 'Один точный образ заменяет десяток слабых слов.', uk: 'Один влучний образ замінює десяток слабких слів.', en: 'Crisp C2 nouns compress verbose explanations.' } },
    ],
    grammarChecks: [
      {
        id: 'c2-4-g1',
        prompt: { ru: 'Какой оттенок несёт прилагательное "laconic"?', uk: 'Який відтінок несе прикметник "laconic"?', en: 'Which nuance best fits "laconic"?' },
        options: ['Rambling and emotional', 'Using remarkably few yet pointed words', 'Loud and aggressive', 'Carelessly vague'],
        correctIndex: 1,
        explanation: { ru: 'laconic = предельно лаконичный, весомый в своей краткости.', uk: 'laconic = вкрай стислий і влучний.', en: 'Concise to the point of dry wit or gravity.' },
      },
    ],
    clozeItems: [
      {
        id: 'c2-4-c1',
        before: 'Constant perfectionism can prove a',
        after: 'sword for ambitious creators.',
        answer: 'double-edged',
        options: ['double-edged', 'ubiquitous', 'ostensible', 'arbitrary'],
        translation: { ru: 'Постоянный перфекционизм может оказаться палкой о двух концах.', uk: 'Перфекціонізм може стати палицею з двома кінцями.', en: 'Calibrated idiom.' },
        explanation: { ru: 'double-edged sword = палка о двух концах.', uk: 'double-edged sword = палиця з двома кінцями.', en: 'Classic idiomatic collocation.' },
      },
    ],
    registerUpgrades: [
      {
        id: 'c2-4-u1',
        plainSentence: 'You have to guess what she really meant because her short reply started big changes.',
        goalLabel: { ru: 'Живой и точный C2', uk: 'Живий і точний C2', en: 'Upgrade to Effortless C2' },
        options: [
          'Reading between the lines reveals how her laconic remark became the catalyst for reform.',
          'Her super short sentence basically made everyone fix stuff.',
          'She barely talked, yet you could tell it changed things.',
        ],
        correctIndex: 0,
        explanation: { ru: 'Идиома «reading between the lines» + «laconic» + «catalyst».', uk: 'Поєднання живої ідіоми й точної лексики C2.', en: 'Blends idiomatic poise with pinpoint C2 diction.' },
      },
    ],
    reading: {
      title: { ru: 'Сила лаконичной точности', uk: 'Сила лаконічної точності', en: 'When Brevity Hits Home' },
      passageEn: 'Fluent speakers learn to read between the lines without losing warmth. Ambition remains a double-edged sword, yet a single laconic insight often acts as the catalyst that unlocks genuine clarity.',
      question: {
        id: 'c2-4-r1',
        prompt: { ru: 'Какую роль может сыграть одно лаконичное наблюдение?', uk: 'Яку роль може відіграти одне лаконічне спостереження?', en: 'What role can one laconic insight play?' },
        options: ['A distraction', 'A catalyst unlocking clarity', 'A barrier to warmth', 'A cliché'],
        correctIndex: 1,
        explanation: { ru: 'В тексте: «acts as the catalyst that unlocks genuine clarity».', uk: 'У тексті: «catalyst that unlocks genuine clarity».', en: 'It acts as a catalyst for clarity.' },
      },
    },
    buildSentence: 'Her laconic verdict became a catalyst for clarity.',
    speakingTarget: 'Perfectionism remains a double-edged sword for ambitious learners.',
    writingAnswer: 'catalyst',
  },
};
