import { useMemo, useState } from 'react';
import { Shuffle, Pin, PinOff } from 'lucide-react';

export default function WinsReminderBanner({ wins, selectedEnergy, onTogglePin, onOpenLogWin }) {
  const [shuffleOffset, setShuffleOffset] = useState(0);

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
  };

  const handleTogglePin = () => {
    if (!activeWin) return;
    onTogglePin(activeWin.id);
    setShuffleOffset(0);
  };

  const outerGradient = isLowEnergy
    ? 'bg-gradient-to-r from-teal-400/35 via-amber-400/25 to-sky-500/30'
    : 'bg-gradient-to-r from-amber-400/25 via-orange-500/15 to-violet-500/25';

  const innerSurfaceGlow = isLowEnergy
    ? 'bg-gradient-to-br from-teal-500/[0.07] via-[#111114] to-amber-500/[0.05]'
    : 'bg-gradient-to-br from-amber-500/[0.06] via-[#111114] to-violet-500/[0.05]';

  if (!activeWin) {
    return (
      <section className={`rounded-2xl p-[1px] transition-colors duration-200 ${outerGradient}`}>
        <div className={`rounded-[15px] px-5 py-5 sm:px-6 ${innerSurfaceGlow}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#a1a1aa]">
                {isLowEnergy
                  ? "You've handled hard days before—here's proof."
                  : 'Wins Reminder'}
              </p>
              <p className="text-sm text-[#f4f4f5]">
                Your Wins Ledger is currently empty. Add one small victory so Anchor can keep it in your corner.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLogWin}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-white/[0.08] px-4 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14] whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Log First Win
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Wins Reminder"
      className={`rounded-2xl p-[1px] transition-colors duration-200 ${outerGradient}`}
    >
      <div className={`rounded-[15px] px-5 py-4 sm:px-6 sm:py-5 ${innerSurfaceGlow}`}>
        <div className="flex flex-col gap-3.5 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span
                className={`font-medium ${
                  isLowEnergy ? 'text-teal-200' : 'text-amber-200/90'
                }`}
              >
                {isLowEnergy
                  ? "You've handled hard days before—here's proof."
                  : 'Proof in your corner'}
              </span>
              <span className="text-[#71717a]" aria-hidden="true">·</span>
              <span className="text-[#a1a1aa]">{activeWin.category}</span>
              <span className="text-[#71717a]" aria-hidden="true">·</span>
              <span className="font-mono-num text-[#71717a]">{activeWin.date}</span>
              {activeWin.pinned && (
                <>
                  <span className="text-[#71717a]" aria-hidden="true">·</span>
                  <span className="text-amber-300/80">Pinned</span>
                </>
              )}
            </div>

            <h2 className="font-display text-lg font-semibold tracking-tight text-[#f4f4f5] sm:text-xl">
              {activeWin.title}
            </h2>

            {activeWin.hardContext && (
              <p className="max-w-3xl text-sm leading-relaxed text-[#a1a1aa]">
                {activeWin.hardContext}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start">
            <button
              type="button"
              onClick={handleShuffle}
              disabled={wins.length <= 1}
              title={wins.length <= 1 ? 'Add another win to shuffle' : 'Show another past win'}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#d4d4d8] transition-transform active:scale-[0.96] hover:bg-white/[0.11] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={handleTogglePin}
              aria-pressed={activeWin.pinned}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform active:scale-[0.96] whitespace-nowrap shrink-0 ${
                activeWin.pinned
                  ? 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/25'
                  : 'bg-white/[0.06] text-[#d4d4d8] hover:bg-white/[0.11] hover:text-[#f4f4f5]'
              }`}
            >
              {activeWin.pinned ? (
                <>
                  <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unpin</span>
                </>
              ) : (
                <>
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
