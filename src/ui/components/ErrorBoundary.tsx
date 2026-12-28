import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#eef3f8] dark:bg-[#0b111b] text-slate-900 dark:text-slate-100">
          <div className="max-w-sm w-full rounded-[28px] p-6 bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 shadow-xl flex flex-col gap-3 text-center">
            <h1 className="font-display text-lg font-bold">AURA ENGLISH</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Произошла ошибка загрузки. Нажмите «Перезагрузить», чтобы восстановить приложение.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
            >
              Перезагрузить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
