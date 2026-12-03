import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface SimResultBannerProps {
  passed: boolean;
  headline: string;
  score: number;
  explanation?: string;
  retryLabel: string;
  onRetry: () => void;
  nextLabel?: string;
  onNext?: () => void;
}

export default function SimResultBanner({
  passed,
  headline,
  score,
  explanation,
  retryLabel,
  onRetry,
  nextLabel,
  onNext,
}: SimResultBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`p-4 rounded-lg border ${
        passed ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {passed ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold text-slate-900">{headline}</span>
        </div>
        <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
          {score}%
        </span>
      </div>
      {explanation && (
        <p className="text-xs text-slate-800 mt-2 leading-relaxed">{explanation}</p>
      )}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
        >
          {retryLabel}
        </button>
        {nextLabel && onNext && (
          <button
            type="button"
            onClick={onNext}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  );
}
