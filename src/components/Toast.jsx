import { X, Check } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-4 left-4 z-40 sm:left-auto lg:bottom-6 sm:right-6 sm:max-w-md"
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.14] bg-[#16161b] px-4 py-3 shadow-2xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <p className="text-xs font-medium leading-snug text-[#f4f4f5]">
            {toast.message}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="rounded-full bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap shrink-0"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="rounded-full p-1.5 text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
