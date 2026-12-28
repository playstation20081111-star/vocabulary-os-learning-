import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import type {
  AgeGroup,
  CefrLevel,
  CurriculumLevel,
  GenderOption,
  LearningGoal,
  OnboardingProfile,
  StudyFocus,
  StudyPlan,
} from '../../contracts/models';
import { useAuth } from '../../app/AuthContext';
import { useProgress } from '../../app/ProgressContext';
import { CURRICULUM_UNITS } from '../../data/curriculum';
import { triggerHaptic } from '../../utils/haptics';
import { evaluatePlacementLevel, generateStudyPlan } from '../../utils/study-plan';
import { LiquidButton } from '../components/LiquidButton';
import { FEATURE_COPY } from '../i18n/feature-copy';

const LEVEL_OPTIONS: CurriculumLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const TARGET_OPTIONS: CefrLevel[] = ['A2', 'B1', 'B2', 'C1', 'C2'];
const GOAL_OPTIONS: LearningGoal[] = [
  'exams',
  'career',
  'travel',
  'relocation',
  'daily',
  'it',
  'media',
  'study',
];
const AGE_OPTIONS: AgeGroup[] = ['u14', '14_17', '18_24', '25_34', '35_49', '50p'];
const GENDER_OPTIONS: GenderOption[] = ['female', 'male', 'other', 'prefer_not_say'];
const TIME_OPTIONS = [5, 10, 15, 20, 30, 45];
const FOCUS_OPTIONS: StudyFocus[] = [
  'speaking',
  'vocabulary',
  'grammar',
  'reading',
  'listening',
  'exams',
];

const PLACEMENT_QUESTIONS = [
  {
    q: 'She ___ coffee every morning.',
    options: ['drink', 'drinks', 'drinking', 'drank'],
    correct: 1,
  },
  {
    q: 'I ___ to Lviv twice so far.',
    options: ['went', 'have been', 'am going', 'was'],
    correct: 1,
  },
  {
    q: 'If I had more time, I ___ learn Spanish.',
    options: ['will', 'would', 'am', 'had'],
    correct: 1,
  },
  {
    q: 'I look forward to ___ from you soon.',
    options: ['hear', 'to hear', 'hearing', 'heard'],
    correct: 2,
  },
  {
    q: 'Rarely ___ such a coherent argument.',
    options: ['we see', 'do we see', 'we saw', 'seeing'],
    correct: 1,
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
  onSkip: () => void;
}

export function OnboardingScreen({ onComplete, onSkip }: OnboardingScreenProps) {
  const { preferences, setDailyGoalReviews } = useAuth();
  const { profile, saveOnboarding } = useProgress();
  const lang = preferences.uiLanguage;
  const copy = FEATURE_COPY[lang].onboarding;
  const minUnit = lang === 'uk' ? 'хв' : lang === 'ru' ? 'мин' : 'min';
  const perDayLabel = lang === 'uk' ? 'хв / день' : lang === 'ru' ? 'мин / день' : 'min / day';

  const [step, setStep] = useState(0); // 0=level, 1=goals, 2=about, 3=time/focus/target, 4=plan summary
  const [quickTestMode, setQuickTestMode] = useState(false);
  const [testIndex, setTestIndex] = useState(0);
  const [testScore, setTestScore] = useState(0);

  const [currentLevel, setCurrentLevel] = useState<CurriculumLevel>(
    profile.onboarding?.currentLevel ?? 'A2'
  );
  const [targetLevel, setTargetLevel] = useState<CefrLevel>(
    profile.onboarding?.targetLevel ?? 'B2'
  );
  const [goals, setGoals] = useState<LearningGoal[]>(
    profile.onboarding?.goals?.length ? profile.onboarding.goals : ['daily']
  );
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(profile.onboarding?.ageGroup ?? '18_24');
  const [gender, setGender] = useState<GenderOption>(
    profile.onboarding?.gender ?? 'prefer_not_say'
  );
  const [dailyMinutes, setDailyMinutes] = useState<number>(
    profile.onboarding?.dailyMinutes ?? 15
  );
  const [focuses, setFocuses] = useState<StudyFocus[]>(
    profile.onboarding?.focuses?.length ? profile.onboarding.focuses : ['vocabulary', 'speaking']
  );

  const [generatedPlan, setGeneratedPlan] = useState<StudyPlan | null>(null);

  const toggleGoal = (goal: LearningGoal) => {
    triggerHaptic('selection');
    setGoals((prev) =>
      prev.includes(goal) ? (prev.length > 1 ? prev.filter((g) => g !== goal) : prev) : [...prev, goal]
    );
  };

  const toggleFocus = (focus: StudyFocus) => {
    triggerHaptic('selection');
    setFocuses((prev) =>
      prev.includes(focus)
        ? prev.length > 1
          ? prev.filter((f) => f !== focus)
          : prev
        : [...prev, focus]
    );
  };

  const handleTestAnswer = (optionIdx: number) => {
    const isRight = optionIdx === PLACEMENT_QUESTIONS[testIndex].correct;
    const nextScore = testScore + (isRight ? 1 : 0);
    triggerHaptic(isRight ? 'success' : 'light');

    if (testIndex + 1 < PLACEMENT_QUESTIONS.length) {
      setTestScore(nextScore);
      setTestIndex(testIndex + 1);
    } else {
      const detected = evaluatePlacementLevel(nextScore, PLACEMENT_QUESTIONS.length);
      setCurrentLevel(detected);
      setQuickTestMode(false);
      setTestIndex(0);
      setTestScore(0);
      setStep(1);
    }
  };

  const buildPlanAndShow = () => {
    const onboarding: OnboardingProfile = {
      currentLevel,
      targetLevel,
      goals,
      focuses,
      ageGroup,
      gender,
      dailyMinutes,
      completedAt: new Date().toISOString(),
    };
    const plan = generateStudyPlan(
      onboarding,
      CURRICULUM_UNITS.map((u) => ({ id: u.id, level: u.level }))
    );
    setGeneratedPlan(plan);
    saveOnboarding(onboarding, plan);
    setDailyGoalReviews(plan.dailyWordTarget);
    triggerHaptic('success');
    setStep(4);
  };

  const progressPercent = useMemo(() => ((step + 1) / 5) * 100, [step]);

  return (
    <div className="glass-stage-rise w-full min-h-dvh flex flex-col justify-between gap-4 py-4 pb-[max(env(safe-area-inset-bottom),24px)]">
      {/* Top Progress Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          {step > 0 && step < 4 ? (
            <LiquidButton
              variant="glass"
              haptic="light"
              aria-label={copy.back}
              onClick={() => {
                if (quickTestMode) {
                  setQuickTestMode(false);
                } else {
                  setStep((s) => Math.max(0, s - 1));
                }
              }}
              className="h-10 w-10 rounded-full p-0"
            >
              <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
            </LiquidButton>
          ) : (
            <span className="text-[12px] font-semibold text-[var(--ink-muted)] tabular-nums">
              {copy.stepLabel} {step + 1} / 5
            </span>
          )}

          {step < 4 && (
            <button
              type="button"
              onClick={onSkip}
              className="text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer px-2 py-1"
            >
              {copy.skip}
            </button>
          )}
        </div>

        <div className="h-1.5 w-full rounded-full bg-[var(--divider-hairline)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Step Card */}
      <div className="liquid-glass-panel rounded-[30px] p-5 flex flex-col gap-4 my-auto">
        {quickTestMode ? (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-[12px] font-semibold text-[var(--accent-primary)] tabular-nums">
                {copy.quickTestTitle} · {testIndex + 1} / {PLACEMENT_QUESTIONS.length}
              </p>
              <h2 className="font-display text-[20px] font-bold text-[var(--ink-primary)] mt-1">
                {PLACEMENT_QUESTIONS[testIndex].q}
              </h2>
              <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">{copy.quickTestSub}</p>
            </div>
            <div className="flex flex-col gap-2">
              {PLACEMENT_QUESTIONS[testIndex].options.map((opt, idx) => (
                <LiquidButton
                  key={opt}
                  variant="glass"
                  haptic="selection"
                  onClick={() => handleTestAnswer(idx)}
                  className="h-12 w-full rounded-2xl justify-start px-4 text-[15px] font-medium"
                >
                  {opt}
                </LiquidButton>
              ))}
            </div>
          </div>
        ) : step === 0 ? (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
                {copy.levelTitle}
              </h1>
              <p className="text-[13.5px] text-[var(--ink-secondary)]">{copy.levelSub}</p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {LEVEL_OPTIONS.map((lvl) => {
                const active = currentLevel === lvl;
                return (
                  <LiquidButton
                    key={lvl}
                    variant={active ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={active}
                    onClick={() => setCurrentLevel(lvl)}
                    className="h-12 rounded-2xl text-[15px] font-bold tabular-nums"
                  >
                    {lvl}
                  </LiquidButton>
                );
              })}
            </div>
            <LiquidButton
              variant="subtle"
              haptic="light"
              onClick={() => {
                setTestIndex(0);
                setTestScore(0);
                setQuickTestMode(true);
              }}
              className="h-11 w-full rounded-2xl text-[13px] font-semibold"
            >
              {copy.takeQuickTest}
            </LiquidButton>
          </>
        ) : step === 1 ? (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
                {copy.goalsTitle}
              </h1>
              <p className="text-[13.5px] text-[var(--ink-secondary)]">{copy.goalsSub}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const active = goals.includes(goal);
                return (
                  <LiquidButton
                    key={goal}
                    variant={active ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={active}
                    onClick={() => toggleGoal(goal)}
                    className="min-h-12 rounded-2xl px-3 text-[13px] font-semibold !whitespace-normal text-center"
                  >
                    {copy.goals[goal]}
                  </LiquidButton>
                );
              })}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
                {copy.aboutTitle}
              </h1>
              <p className="text-[13.5px] text-[var(--ink-secondary)]">{copy.aboutSub}</p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.ageLabel}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {AGE_OPTIONS.map((age) => (
                  <LiquidButton
                    key={age}
                    variant={ageGroup === age ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={ageGroup === age}
                    onClick={() => setAgeGroup(age)}
                    className="h-11 rounded-2xl text-[13px] font-semibold tabular-nums"
                  >
                    {copy.ages[age]}
                  </LiquidButton>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.genderLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {GENDER_OPTIONS.map((g) => (
                  <LiquidButton
                    key={g}
                    variant={gender === g ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={gender === g}
                    onClick={() => setGender(g)}
                    className="h-11 rounded-2xl text-[13px] font-semibold"
                  >
                    {copy.genders[g]}
                  </LiquidButton>
                ))}
              </div>
            </div>
          </>
        ) : step === 3 ? (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
                {copy.timeTitle}
              </h1>
              <p className="text-[13.5px] text-[var(--ink-secondary)]">{copy.timeSub}</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TIME_OPTIONS.map((mins) => (
                <LiquidButton
                  key={mins}
                  variant={dailyMinutes === mins ? 'primary' : 'glass'}
                  haptic="selection"
                  aria-pressed={dailyMinutes === mins}
                  onClick={() => setDailyMinutes(mins)}
                  className="h-11 rounded-2xl text-[14px] font-bold tabular-nums"
                >
                  {mins} {minUnit}
                </LiquidButton>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.focusLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_OPTIONS.map((focus) => {
                  const active = focuses.includes(focus);
                  return (
                    <LiquidButton
                      key={focus}
                      variant={active ? 'primary' : 'glass'}
                      haptic="selection"
                      aria-pressed={active}
                      onClick={() => toggleFocus(focus)}
                      className="h-9 rounded-xl px-3 text-[12px] font-semibold"
                    >
                      {copy.focuses[focus]}
                    </LiquidButton>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {copy.targetLabel}
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {TARGET_OPTIONS.map((lvl) => (
                  <LiquidButton
                    key={lvl}
                    variant={targetLevel === lvl ? 'primary' : 'glass'}
                    haptic="selection"
                    aria-pressed={targetLevel === lvl}
                    onClick={() => setTargetLevel(lvl)}
                    className="h-9 rounded-xl text-[12.5px] font-bold tabular-nums"
                  >
                    {lvl}
                  </LiquidButton>
                ))}
              </div>
            </div>
          </>
        ) : (
          generatedPlan && (
            <div className="flex flex-col gap-4 items-center text-center">
              <span className="h-14 w-14 rounded-[22px] bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center">
                <Sparkles className="w-7 h-7" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="font-display text-[22px] font-bold text-[var(--ink-primary)]">
                  {copy.resultTitle}
                </h1>
                <p className="text-[13.5px] text-[var(--ink-secondary)]">{copy.resultSub}</p>
              </div>

              <div className="w-full rounded-2xl bg-[var(--glass-bg-subtle)] border border-[var(--divider-hairline)] p-4 flex flex-col gap-3 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-bold text-[var(--ink-primary)]">
                    {generatedPlan.startLevel} → {generatedPlan.targetLevel}
                  </span>
                  <span className="text-[12.5px] font-semibold text-[var(--accent-primary)] tabular-nums">
                    {generatedPlan.dailyMinutes} {perDayLabel}
                  </span>
                </div>
                <p className="text-[12.5px] text-[var(--ink-secondary)]">
                  {copy.tracks[generatedPlan.trackKey]}
                </p>

                <div className="grid grid-cols-2 gap-2 text-[12.5px] tabular-nums pt-1 border-t border-[var(--divider-hairline)]">
                  <div className="flex flex-col">
                    <span className="font-display text-[18px] font-bold text-[var(--ink-primary)]">
                      {generatedPlan.dailyWordTarget}
                    </span>
                    <span className="text-[var(--ink-muted)]">{copy.wordsDay}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-display text-[18px] font-bold text-[var(--ink-primary)]">
                      ~{generatedPlan.estimatedWeeks}
                    </span>
                    <span className="text-[var(--ink-muted)]">{copy.weeksEst}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1 border-t border-[var(--divider-hairline)]">
                  <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                    {copy.breakdownTitle}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 text-[12px] text-[var(--ink-secondary)] tabular-nums">
                    <span>
                      {copy.bdVocab}: <strong>{generatedPlan.breakdown.vocabMinutes} {minUnit}</strong>
                    </span>
                    <span>
                      {copy.bdGrammar}: <strong>{generatedPlan.breakdown.grammarMinutes} {minUnit}</strong>
                    </span>
                    <span>
                      {copy.bdPractice}: <strong>{generatedPlan.breakdown.practiceMinutes} {minUnit}</strong>
                    </span>
                    {generatedPlan.breakdown.examMinutes > 0 && (
                      <span>
                        {copy.bdExam}: <strong>{generatedPlan.breakdown.examMinutes} {minUnit}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Bottom Action Button */}
      {!quickTestMode && (
        <LiquidButton
          variant="primary"
          haptic="medium"
          onClick={() => {
            if (step < 3) {
              setStep((s) => s + 1);
            } else if (step === 3) {
              buildPlanAndShow();
            } else {
              onComplete();
            }
          }}
          className="h-12 w-full rounded-2xl text-[15px] font-semibold"
        >
          {step === 4 && <Check className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />}
          <span>{step < 3 ? copy.next : step === 3 ? copy.finish : copy.startPlan}</span>
        </LiquidButton>
      )}
    </div>
  );
}
