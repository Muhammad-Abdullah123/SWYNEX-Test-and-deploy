import { AlertTriangle, Inbox, RefreshCw, ShieldAlert } from 'lucide-react';
import type { ApiErrorState } from '../types/booking';

export function LoadingGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading available services"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-[196px] rounded-xl border border-[#232F43] bg-[#141D2C] p-5"
        >
          <div className="h-3 w-24 animate-pulse rounded bg-[#232F43]" />
          <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-[#232F43]" />
          <div className="mt-3 h-4 w-full animate-pulse rounded bg-[#1E2A3D]" />
          <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-[#1E2A3D]" />
          <div className="mt-8 flex items-center justify-between border-t border-[#232F43] pt-4">
            <div className="h-4 w-20 animate-pulse rounded bg-[#232F43]" />
            <div className="h-9 w-24 animate-pulse rounded-lg bg-[#232F43]" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ErrorPanelProps {
  error: ApiErrorState;
  onRetry?: () => void;
  onResetSimulation?: () => void;
}

export function ErrorPanel({ error, onRetry, onResetSimulation }: ErrorPanelProps) {
  const Icon = error.httpStatus === 409 ? ShieldAlert : AlertTriangle;
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#FB7185]/45 bg-[#141D2C] p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FB7185]/15 text-[#FB7185]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs text-[#FB7185] tabular-nums">
              Error · {error.code}
              {error.httpStatus ? ` (HTTP ${error.httpStatus})` : ''}
            </p>
            <h3 className="mt-1 text-base font-semibold text-[#F8FAFC]">
              {error.title}
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#A6B4C8]">
              {error.message}
            </p>
            <p className="mt-2 text-xs text-[#A6B4C8]">
              No booking confirmation was created and no sensitive server details are displayed.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onResetSimulation && (
            <button
              type="button"
              onClick={onResetSimulation}
              className="min-h-[44px] whitespace-nowrap rounded-lg border border-[#31425D] bg-[#0E1522] px-4 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE]"
            >
              Restore Normal Mode
            </button>
          )}
          {error.retryable && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#10B981] px-4 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Request
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface EmptyStatePanelProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyStatePanel({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStatePanelProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#232F43] bg-[#141D2C] px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0E1522] text-[#A6B4C8]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#F8FAFC]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#A6B4C8]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[44px] whitespace-nowrap rounded-lg bg-[#10B981] px-5 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
