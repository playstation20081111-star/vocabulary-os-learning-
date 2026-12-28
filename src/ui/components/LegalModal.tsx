import { useEffect } from 'react';
import { Shield, FileText, X } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import type { UiLanguage } from '../../contracts/models';
import { LiquidButton } from './LiquidButton';

export type LegalDocKind = 'privacy' | 'terms';

interface LegalModalProps {
  doc: LegalDocKind | null;
  onClose: () => void;
  onSwitchDoc: (next: LegalDocKind) => void;
}

const LEGAL_COPY: Record<
  UiLanguage,
  {
    privacyTab: string;
    termsTab: string;
    close: string;
    updated: string;
    privacyTitle: string;
    privacySections: Array<{ heading: string; body: string }>;
    termsTitle: string;
    termsSections: Array<{ heading: string; body: string }>;
  }
> = {
  ru: {
    privacyTab: 'Конфиденциальность',
    termsTab: 'Условия',
    close: 'Закрыть',
    updated: 'Обновлено: декабрь 2026',
    privacyTitle: 'Политика конфиденциальности',
    privacySections: [
      {
        heading: '1. Какие данные мы храним',
        body: 'При входе через Google, Apple или электронную почту через Firebase Authentication мы получаем ваше имя, email и уникальный идентификатор профиля. Ваш словарь, настройки, серия дней и результаты тестов сохраняются в базе данных Cloud Firestore и локально на устройстве.',
      },
      {
        heading: '2. Гостевой режим',
        body: 'При выборе «Продолжить без аккаунта» данные не отправляются в облачный профиль — словарь и прогресс хранятся только локально в памяти вашего браузера.',
      },
      {
        heading: '3. Как используются данные',
        body: 'Данные используются исключительно для синхронизации вашего обучения между устройствами, подбора повторений и сохранения личного словаря. Мы не продаём и не передаём ваши данные рекламным сетям.',
      },
      {
        heading: '4. Удаление данных',
        body: 'Вы можете выйти из аккаунта, очистить локальный словарь в настройках браузера или запросить полное удаление учётной записи по адресу поддержки сервиса.',
      },
    ],
    termsTitle: 'Условия использования',
    termsSections: [
      {
        heading: '1. Назначение сервиса',
        body: 'AURA ENGLISH — образовательное веб-приложение для изучения английского языка, интервального повторения лексики и подготовки к экзаменам (НМТ, ЗНО, IELTS, TOEFL, Cambridge).',
      },
      {
        heading: '2. Аккаунт и ответственность',
        body: 'Вы несёте ответственность за сохранность пароля и доступа к вашему аккаунту Google, Apple или email. Не размещайте в пользовательских записях конфиденциальные секреты и не нарушайте права третьих лиц.',
      },
      {
        heading: '3. Интеллектуальная собственность и материалы',
        body: 'Учебные курсы, словарные подборки и тренировочные тесты предоставляются в образовательных целях. Пользовательские списки слов принадлежат их автору.',
      },
      {
        heading: '4. Доступность и обновления',
        body: 'Приложение может обновляться автоматически для улучшения стабильности, качества контента и безопасности без переустановки на устройстве.',
      },
    ],
  },
  uk: {
    privacyTab: 'Конфіденційність',
    termsTab: 'Умови',
    close: 'Закрити',
    updated: 'Оновлено: грудень 2026',
    privacyTitle: 'Політика конфіденційності',
    privacySections: [
      {
        heading: '1. Які дані ми зберігаємо',
        body: 'Під час входу через Google, Apple або електронну пошту через Firebase Authentication ми отримуємо ваше ім’я, email та ідентифікатор профілю. Ваш словник, налаштування, серія днів і результати тестів зберігаються в Cloud Firestore та локально на пристрої.',
      },
      {
        heading: '2. Гостьовий режим',
        body: 'Якщо обрати «Продовжити без акаунта», дані не передаються у хмарний профіль — словник і прогрес зберігаються лише локально у вашому браузері.',
      },
      {
        heading: '3. Використання даних',
        body: 'Дані використовуються виключно для синхронізації навчання між пристроями, підбору повторень і збереження особистого словника. Ми не передаємо дані рекламним мережам.',
      },
      {
        heading: '4. Видалення даних',
        body: 'Ви можете вийти з акаунта, очистити локальне сховище браузера або звернутися щодо повного видалення облікового запису.',
      },
    ],
    termsTitle: 'Умови використання',
    termsSections: [
      {
        heading: '1. Призначення сервісу',
        body: 'AURA ENGLISH — освітній вебзастосунок для вивчення англійської мови, інтервального повторення слів і підготовки до іспитів (НМТ, ЗНО, IELTS, TOEFL, Cambridge).',
      },
      {
        heading: '2. Акаунт і безпека',
        body: 'Ви відповідаєте за збереження пароля та доступу до вашого акаунта Google, Apple або email. Не зберігайте у нотатках чутливі секрети.',
      },
      {
        heading: '3. Навчальні матеріали',
        body: 'Курси, добірки лексики й тренувальні тести надаються для навчання. Власні списки слів належать користувачеві.',
      },
      {
        heading: '4. Оновлення застосунку',
        body: 'Застосунок може оновлюватися автоматично для підвищення якості та безпеки без повторного встановлення.',
      },
    ],
  },
  en: {
    privacyTab: 'Privacy Policy',
    termsTab: 'Terms of Service',
    close: 'Close',
    updated: 'Updated: December 2026',
    privacyTitle: 'Privacy Policy',
    privacySections: [
      {
        heading: '1. Data We Collect',
        body: 'When you sign in via Google, Apple, or email through Firebase Authentication, we store your display name, email, and user ID. Your vocabulary, preferences, streaks, and exam attempts sync with Cloud Firestore and local device storage.',
      },
      {
        heading: '2. Guest Mode',
        body: 'When using “Continue without account”, learning data stays strictly on your device in browser localStorage and is never uploaded to a cloud profile.',
      },
      {
        heading: '3. How Data Is Used',
        body: 'Your information is used solely to power cross-device study sync, spaced repetition, and personal word lists. We do not sell or share personal data with ad brokers.',
      },
      {
        heading: '4. Data Control & Deletion',
        body: 'You may sign out anytime, clear local browser storage, or request full deletion of your cloud account and synced study records.',
      },
    ],
    termsTitle: 'Terms of Service',
    termsSections: [
      {
        heading: '1. Educational Purpose',
        body: 'AURA ENGLISH is a language learning platform designed for vocabulary mastery, grammar practice, and structured exam preparation (NMT, ZNO, IELTS, TOEFL, Cambridge).',
      },
      {
        heading: '2. Account Responsibility',
        body: 'You are responsible for safeguarding access to your email, Google, or Apple credentials and complying with applicable laws when adding custom content.',
      },
      {
        heading: '3. Content Ownership',
        body: 'Custom word lists and notes imported by you remain yours. Built-in curriculum modules and practice banks are provided solely for personal study.',
      },
      {
        heading: '4. Service Updates',
        body: 'We may deliver security and feature updates in-app to keep content accurate and reliable without requiring manual reinstallation.',
      },
    ],
  },
};

export function LegalModal({ doc, onClose, onSwitchDoc }: LegalModalProps) {
  const { preferences } = useAuth();
  const copy = LEGAL_COPY[preferences.uiLanguage];

  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === 'privacy';
  const title = isPrivacy ? copy.privacyTitle : copy.termsTitle;
  const sections = isPrivacy ? copy.privacySections : copy.termsSections;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/45 backdrop-blur-[8px] p-3 sm:p-6 pb-[max(env(safe-area-inset-bottom),16px)]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-panel glass-swap-in w-full max-w-[402px] sm:max-w-[540px] max-h-[86dvh] rounded-[32px] p-5 sm:p-6 flex flex-col gap-4 bg-white/95 dark:bg-[#111b2e]/96">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-10 w-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] inline-flex items-center justify-center shrink-0">
              {isPrivacy ? <Shield className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </span>
            <div className="flex flex-col min-w-0">
              <h2
                id="legal-modal-title"
                className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--ink-primary)] leading-tight"
              >
                {title}
              </h2>
              <span className="text-[11.5px] text-[var(--ink-muted)]">{copy.updated}</span>
            </div>
          </div>

          <LiquidButton
            variant="glass"
            haptic="light"
            aria-label={copy.close}
            onClick={onClose}
            className="h-9 w-9 rounded-full p-0 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </LiquidButton>
        </div>

        <div className="liquid-track grid grid-cols-2 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => onSwitchDoc('terms')}
            className={`min-h-[38px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
              !isPrivacy
                ? 'bg-[var(--glass-bg-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {copy.termsTab}
          </button>
          <button
            type="button"
            onClick={() => onSwitchDoc('privacy')}
            className={`min-h-[38px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
              isPrivacy
                ? 'bg-[var(--glass-bg-strong)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {copy.privacyTab}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain pr-1 flex flex-col gap-3.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
          {sections.map((section) => (
            <section key={section.heading} className="flex flex-col gap-1">
              <h3 className="font-display text-[14px] font-bold text-[var(--ink-primary)]">
                {section.heading}
              </h3>
              <p>{section.body}</p>
            </section>
          ))}
        </div>

        <LiquidButton
          variant="primary"
          haptic="light"
          onClick={onClose}
          className="h-11 w-full rounded-2xl text-[14px] font-semibold"
        >
          {copy.close}
        </LiquidButton>
      </div>
    </div>
  );
}
