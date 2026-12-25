import { useEffect, useState } from 'react';
import { Moon, X, Check } from 'lucide-react';
import { WIN_CATEGORIES, getTodayDateString } from '../data/seedData.js';

export default function EveningWrapUpModal({ isOpen, onClose, onSaveWrapUp }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [hardContext, setHardContext] = useState('');
  const [savedWinTitle, setSavedWinTitle] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setCategory('Personal');
    setHardContext('');
    setSavedWinTitle('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const trimmedTitle = title.trim();
    onSaveWrapUp({
      title: trimmedTitle,
      category,
      date: getTodayDateString(),
      hardContext: hardContext.trim() || 'Recorded during evening closeout.',
      proofNote: 'Evening wrap-up reflection',
      pinned: false,
    });
    setSavedWinTitle(trimmedTitle);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wrapup-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-gradient-to-b from-[#13141a] to-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-400/10 text-teal-200">
              <Moon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="wrapup-modal-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
                Evening Wrap-Up
              </h2>
              <p className="text-xs text-[#71717a]">2-minute closeout</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {savedWinTitle ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border border-teal-400/25 bg-gradient-to-br from-teal-400/10 to-sky-500/5 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-teal-200">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Saved to your Wins Ledger</span>
              </div>
              <p className="text-sm font-medium text-[#f4f4f5]">
                &ldquo;{savedWinTitle}&rdquo;
              </p>
              <p className="text-xs leading-relaxed text-[#a1a1aa]">
                Whatever stayed unfinished today can wait calmly until tomorrow. You showed up, and closing the day intentionally is enough.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-full bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0"
              >
                Close for Tonight
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#e4e4e7]">
              Before you close the day, record one thing that worked today (even if it felt small).
            </p>

            <div className="space-y-1.5">
              <label htmlFor="wrapup-title" className="block text-xs font-medium text-[#a1a1aa]">
                What worked today?
              </label>
              <input
                id="wrapup-title"
                type="text"
                required
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Took a 10-minute breather before answering a tense message"
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#a1a1aa]">Category</span>
              <div className="flex flex-wrap gap-2">
                {WIN_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-teal-400/20 text-teal-200'
                          : 'bg-[#09090b] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wrapup-context" className="block text-xs font-medium text-[#a1a1aa]">
                Context or reflection (optional)
              </label>
              <textarea
                id="wrapup-context"
                rows={2}
                value={hardContext}
                onChange={(e) => setHardContext(e.target.value)}
                placeholder="e.g., Energy was low after noon, so keeping expectations realistic helped."
                className="w-full rounded-xl border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-full px-4 py-2 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
              >
                Not now
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-full bg-gradient-to-r from-teal-300 to-sky-300 px-5 py-2 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              >
                Save &amp; Wrap Up
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
