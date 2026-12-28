import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../app/AuthContext';
import type { UiLanguage } from '../../contracts/models';
import { usePWAInstall } from '../../utils/usePWAInstall';
import { LiquidButton } from './LiquidButton';

const COPY: Record<
  UiLanguage,
  {
    installApp: string;
    installIphone: string;
    modalTitle: string;
    modalSub: string;
    step1: string;
    step2: string;
    step3: string;
    safariNote: string;
    close: string;
  }
> = {
  ru: {
    installApp: 'Установить приложение',
    installIphone: 'Установить на iPhone',
    modalTitle: 'Установка на iPhone',
    modalSub: 'Добавьте AURA ENGLISH на экран «Домой», чтобы запускать без рамок браузера и с иконкой.',
    step1: 'Откройте эту страницу в браузере Safari на iPhone.',
    step2: 'Нажмите кнопку «Поделиться» (квадрат со стрелкой вверх) внизу экрана.',
    step3: 'Выберите «На экран „Домой“» → нажмите «Добавить».',
    safariNote: 'Важно: установка работает именно в Safari (не во встроенном браузере Telegram или Chrome).',
    close: 'Понятно',
  },
  uk: {
    installApp: 'Встановити застосунок',
    installIphone: 'Встановити на iPhone',
    modalTitle: 'Встановлення на iPhone',
    modalSub: 'Додайте AURA ENGLISH на початковий екран, щоб відкривати як окремий застосунок з іконкою.',
    step1: 'Відкрийте цю сторінку в браузері Safari на iPhone.',
    step2: 'Натисніть кнопку «Поділитися» (квадрат зі стрілкою вгору) внизу екрана.',
    step3: 'Оберіть «На початковий екран» → натисніть «Додати».',
    safariNote: 'Важливо: встановлення працює саме в Safari (не у вбудованому браузері Telegram або Chrome).',
    close: 'Зрозуміло',
  },
  en: {
    installApp: 'Install App',
    installIphone: 'Install on iPhone',
    modalTitle: 'Install on iPhone',
    modalSub: 'Add AURA ENGLISH to your Home Screen for a full-screen native-like app experience.',
    step1: 'Open this link in Safari on your iPhone.',
    step2: 'Tap the Share button (square with upward arrow) in the Safari bar.',
    step3: 'Scroll down, tap Add to Home Screen, then tap Add.',
    safariNote: 'Note: Home Screen installation must be done from Safari (not inside Telegram or Chrome).',
    close: 'Got it',
  },
};

export function PWAInstallButton() {
  const { preferences } = useAuth();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = COPY[preferences.uiLanguage];

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      {isInstallable ? (
        <LiquidButton
          variant="primary"
          haptic="medium"
          onClick={() => {
            void install();
          }}
          className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.installApp}</span>
        </LiquidButton>
      ) : (
        <LiquidButton
          variant="primary"
          haptic="light"
          onClick={() => setShowIOSGuide(true)}
          className="h-11 w-full rounded-2xl text-[13.5px] font-semibold"
        >
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.installIphone}</span>
        </LiquidButton>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-ios-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 backdrop-blur-[6px] p-3 sm:p-6 pb-[max(env(safe-area-inset-bottom),16px)]"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowIOSGuide(false);
          }}
        >
          <div className="liquid-glass-panel glass-swap-in w-full max-w-[402px] sm:max-w-[460px] rounded-[30px] p-5 flex flex-col gap-4 bg-white/92 dark:bg-slate-900/95">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h3
                  id="pwa-ios-guide-title"
                  className="font-display text-[18px] font-bold text-[var(--ink-primary)]"
                >
                  {t.modalTitle}
                </h3>
                <p className="text-[12.5px] text-[var(--ink-muted)] leading-snug">{t.modalSub}</p>
              </div>
              <LiquidButton
                variant="glass"
                haptic="light"
                aria-label={t.close}
                onClick={() => setShowIOSGuide(false)}
                className="h-9 w-9 rounded-full p-0 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </LiquidButton>
            </div>

            <div className="flex flex-col gap-2.5 text-[13px] text-[var(--ink-primary)]">
              <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--glass-bg-subtle)] p-3">
                <span className="h-6 w-6 rounded-full bg-[var(--accent-primary)] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="leading-snug">{t.step1}</span>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--glass-bg-subtle)] p-3">
                <span className="h-6 w-6 rounded-full bg-[var(--accent-primary)] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-snug">{t.step2}</span>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--glass-bg-subtle)] p-3">
                <span className="h-6 w-6 rounded-full bg-[var(--accent-primary)] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                  <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-snug">{t.step3}</span>
              </div>
            </div>

            <p className="text-[11.5px] text-amber-600 dark:text-amber-400 leading-snug">
              {t.safariNote}
            </p>

            <LiquidButton
              variant="primary"
              haptic="medium"
              onClick={() => setShowIOSGuide(false)}
              className="h-11 w-full rounded-2xl text-[14px] font-semibold"
            >
              {t.close}
            </LiquidButton>
          </div>
        </div>
      )}
    </>
  );
}
