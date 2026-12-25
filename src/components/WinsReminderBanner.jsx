import { useMemo, useState } from 'react';
import { Shuffle, Pin, PinOff, ChevronDown, ChevronUp } from 'lucide-react';

export default function WinsReminderBanner({ wins, selectedEnergy, onTogglePin, onOpenLogWin }) {
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const [showContext, setShowContext] = useState(false);

  const isLowEnergy = selectedEnergy <= 2;

  const activeWin = useMemo(() => {
    if (!wins || wins.length === 0) return null;
    const pinnedIndex = wins.findIndex((w) => w.pinned);
    if (pinnedIndex !== -1 && shuffleOffset === 0) {
      return wins[pinnedIndex];
    }
    const baseIndex = pinnedIndex !== -1 ? pinnedIndex : 0;
    const targetIndex = (baseIndex + shuffleOffset) % wins.length;
    return wins[targetIndex];
  }, [wins, shuffleOffset]);

  const handleShuffle = () => {
    if (!wins || wins.length <= 1) return;
    setShuffleOffset((prev) => (prev + 1) % wins.length);
    setShowContext(false);
  };

  const handleTogglePin = () => {
    if (!activeWin) return;
    onTogglePin(activeWin.id);
    setShuffleOffset(0);
  };

  if (!activeWin) {
    return (
      <section
        aria-label="Wins Reminder"
        className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#111114] px-4 py-3.5 sm:px-5"
      >
        <p className="text-xs text-[#a1a1aa]">
          Your Wins Ledger is empty. Log a small win to keep proof in your corner.
        </p>
        <button
          type="button"
          onClick={onOpenLogWin}
          className="min-h-[36px] rounded-full bg-white/[0.08] px-3.5 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14] whitespace-nowrap shrink-0"
        >
          Log First Win
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Wins Reminder"
      className={`rounded-2xl border bg-[#111114] px-4 py-3.5 transition-colors sm:px-5 ${
        isLowEnergy
          ? 'border-teal-400/25'
          : activeWin.pinned
            ? 'border-amber-400/25'
            : 'border-white/[0.08]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 text-xs">
            <span className={isLowEnergy ? 'font-medium text-teal-300' : 'font-medium text-amber-200/90'}>
              {isLowEnergy ? 'Proof on a low day' : 'Recent proof'}
            </span>
            <span className="text-[#71717a]" aria-hidden="true">·</span>
            <span className="text-[#71717a] truncate">{activeWin.category}</span>
          </div>
          <p className="truncate font-display text-sm font-semibold text-[#f4f4f5] sm:text-base">
            {activeWin.title}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeWin.hardContext && (
            <button
              type="button"
              onClick={() => setShowContext((prev) => !prev)}
              aria-expanded={showContext}
              aria-label={showContext ? 'Hide win context' : 'Show win context'}
              title={showContext ? 'Hide context' : 'Read context'}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
            >
              {showContext ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleShuffle}
            disabled={wins.length <= 1}
            aria-label="Show another past win"
            title="Show another past win"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleTogglePin}
            aria-pressed={activeWin.pinned}
            aria-label={activeWin.pinned ? 'Unpin win' : 'Pin win'}
            title={activeWin.pinned ? 'Unpin win' : 'Pin win'}
            className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full transition-colors ${
              activeWin.pinned
                ? 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                : 'text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f4f4f5]'
            }`}
          >
            {activeWin.pinned ? (
              <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {showContext && activeWin.hardContext && (
        <p className="mt-2.5 border-t border-white/[0.06] pt-2.5 text-xs leading-relaxed text-[#a1a1aa]">
          {activeWin.hardContext}
        </p>
      )}
    </section>
  );
}
