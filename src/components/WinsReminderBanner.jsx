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
        className="flex items-center justify-between gap-4 border-y border-white/[0.07] py-3.5"
      >
        <p className="text-xs text-[#71717a]">
          Your Wins Ledger is empty. Log one small win to keep proof in your corner.
        </p>
        <button
          type="button"
          onClick={onOpenLogWin}
          className="min-h-[36px] rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.05] whitespace-nowrap shrink-0"
        >
          Log First Win
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Wins Reminder"
      className="border-y border-white/[0.07] py-3.5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 text-xs text-[#71717a]">
            <span className={activeWin.pinned ? 'text-amber-200/90' : 'text-[#a1a1aa]'}>
              {isLowEnergy ? 'Proof on a low day' : 'Recent proof'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{activeWin.category}</span>
          </div>
          <p className="truncate font-display text-sm font-medium text-[#f4f4f5]">
            {activeWin.title}
          </p>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {activeWin.hardContext && (
            <button
              type="button"
              onClick={() => setShowContext((prev) => !prev)}
              aria-expanded={showContext}
              aria-label={showContext ? 'Hide win context' : 'Show win context'}
              title={showContext ? 'Hide context' : 'Read context'}
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.04] hover:text-[#f4f4f5]"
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
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.04] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleTogglePin}
            aria-pressed={activeWin.pinned}
            aria-label={activeWin.pinned ? 'Unpin win' : 'Pin win'}
            title={activeWin.pinned ? 'Unpin win' : 'Pin win'}
            className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
              activeWin.pinned
                ? 'text-amber-200 hover:bg-white/[0.04]'
                : 'text-[#71717a] hover:bg-white/[0.04] hover:text-[#f4f4f5]'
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
        <p className="mt-2 text-xs leading-relaxed text-[#a1a1aa]">
          {activeWin.hardContext}
        </p>
      )}
    </section>
  );
}
