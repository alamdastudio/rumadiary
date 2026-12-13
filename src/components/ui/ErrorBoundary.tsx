import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error?.message || 'Terjadi kendala tak terduga saat memuat tampilan.',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-[100dvh] flex items-center justify-center px-5 py-12 bg-[var(--bg-grouped)] text-[var(--label-primary)]">
        <div className="liquid-glass rounded-[22px] max-w-md w-full p-6 sm:p-7 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-[14px] bg-rose-500/12 text-rose-700 dark:text-rose-300 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
              Terjadi Kendala Tampilan
            </h1>
            <p className="text-[13px] text-[var(--label-secondary)] leading-relaxed">
              {this.state.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.85} aria-hidden="true" />
            <span>Muat Ulang Aplikasi</span>
          </button>
        </div>
      </main>
    );
  }
}
