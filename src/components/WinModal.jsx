import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WIN_CATEGORIES, getTodayDateString } from '../data/seedData.js';

export default function WinModal({ isOpen, initialWin, onClose, onSave }) {
  const isEditing = Boolean(initialWin && initialWin.id);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Shipped');
  const [date, setDate] = useState(getTodayDateString());
  const [hardContext, setHardContext] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialWin?.title || '');
    setCategory(
      initialWin?.category && WIN_CATEGORIES.includes(initialWin.category)
        ? initialWin.category
        : 'Shipped'
    );
    setDate(initialWin?.date || getTodayDateString());
    setHardContext(initialWin?.hardContext || '');
    setProofNote(initialWin?.proofNote || '');
    setPinned(Boolean(initialWin?.pinned));
  }, [isOpen, initialWin]);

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
    onSave({
      id: initialWin?.id || null,
      title: title.trim(),
      category,
      date: date || getTodayDateString(),
      hardContext: hardContext.trim(),
      proofNote: proofNote.trim(),
      pinned,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="win-modal-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
              {isEditing ? 'Edit Win' : 'Log a Win'}
            </h2>
            <p className="text-xs leading-relaxed text-[#a1a1aa]">
              Small wins count—closing a loop, holding a boundary, or resting on purpose belongs here too.
            </p>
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="win-title" className="block text-xs font-medium text-[#a1a1aa]">
              What did you finish, protect, or move forward?
            </label>
            <input
              id="win-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Held my boundary around ending work at 5:30"
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="win-category" className="block text-xs font-medium text-[#a1a1aa]">
                Category
              </label>
              <select
                id="win-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3 py-2.5 text-sm text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {WIN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="win-date" className="block text-xs font-medium text-[#a1a1aa]">
                Date
              </label>
              <input
                id="win-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3 py-2.5 text-sm text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="win-hard-context" className="block text-xs font-medium text-[#a1a1aa]">
              Why it mattered or what made it hard (optional)
            </label>
            <textarea
              id="win-hard-context"
              rows={2}
              value={hardContext}
              onChange={(e) => setHardContext(e.target.value)}
              placeholder="e.g., Showed up even with low energy after a rough morning."
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="win-proof-note" className="block text-xs font-medium text-[#a1a1aa]">
              Proof note or link (optional)
            </label>
            <input
              id="win-proof-note"
              type="text"
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="e.g., PR merged, journal note, or screenshot saved"
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <label className="flex min-h-[40px] items-center gap-2.5 pt-1 text-xs text-[#a1a1aa] cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#09090b] accent-amber-400"
            />
            <span>Pin this win to the Today reminder banner</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-full px-4 py-2 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-5 py-2 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {isEditing ? 'Save Changes' : 'Save Win'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
