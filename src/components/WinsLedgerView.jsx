import { useMemo, useState } from 'react';
import { Search, Pin, PinOff, Pencil, Trash2, Plus } from 'lucide-react';
import { WIN_CATEGORIES } from '../data/seedData.js';

export default function WinsLedgerView({
  wins,
  onTogglePin,
  onEditWin,
  onDeleteWin,
  onOpenLogWin,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const winsThisMonth = wins.filter((w) => (w.date || '').startsWith(currentMonthPrefix)).length;

    const sortedByDate = [...wins].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const mostRecentCategory = sortedByDate[0]?.category || '—';

    return {
      total: wins.length,
      thisMonth: winsThisMonth,
      recentCategory: mostRecentCategory,
    };
  }, [wins]);

  const filteredWins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...wins]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.date || '').localeCompare(a.date || '');
      })
      .filter((win) => {
        const matchesCat = selectedCategory === 'All' || win.category === selectedCategory;
        if (!matchesCat) return false;
        if (!q) return true;
        return (
          win.title.toLowerCase().includes(q) ||
          (win.hardContext || '').toLowerCase().includes(q) ||
          (win.proofNote || '').toLowerCase().includes(q) ||
          win.category.toLowerCase().includes(q)
        );
      });
  }, [wins, searchQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Header & Summary Stats Strip */}
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
            Wins Ledger
          </h1>
          <p className="text-sm text-[#a1a1aa]">
            Concrete evidence of progress, boundaries held, and hard days navigated.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6 sm:gap-10">
          <div>
            <p className="text-xs text-[#71717a]">Total Wins</p>
            <p className="font-mono-num mt-1 text-xl font-semibold text-[#f4f4f5]">
              {stats.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#71717a]">This Month</p>
            <p className="font-mono-num mt-1 text-xl font-semibold text-[#f4f4f5]">
              {stats.thisMonth}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#71717a]">Most Recent</p>
            <p className="mt-1 text-xl font-semibold text-amber-200/90">
              {stats.recentCategory}
            </p>
          </div>
        </div>
      </div>

      {/* Search & Category Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search wins, context, or notes..."
            aria-label="Search wins"
            className="w-full rounded-full border border-white/[0.08] bg-[#111114] py-2.5 pl-10 pr-4 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap" role="group" aria-label="Filter wins by category">
          {['All', ...WIN_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-transform active:scale-[0.96] whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-[#111114] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Wins Grid */}
      {filteredWins.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#f4f4f5]">
            {wins.length === 0
              ? 'No wins logged yet'
              : 'No wins match your current search or filter'}
          </p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#a1a1aa]">
            Small wins count—closing a loop, holding a boundary, or resting on purpose belongs here too.
          </p>
          <div className="pt-1">
            {wins.length === 0 ? (
              <button
                type="button"
                onClick={onOpenLogWin}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log First Win</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="min-h-[40px] rounded-full bg-white/[0.07] px-5 py-2 text-xs font-medium text-[#f4f4f5] hover:bg-white/[0.12] whitespace-nowrap shrink-0"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredWins.map((win) => (
            <article
              key={win.id}
              className={`flex flex-col justify-between rounded-2xl border bg-[#111114] p-5 transition-colors hover:bg-[#16161b] ${
                win.pinned ? 'border-amber-400/30' : 'border-white/[0.08]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#a1a1aa]">
                    <span className="font-medium text-amber-200/90">{win.category}</span>
                    <span className="text-[#71717a]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#71717a]">{win.date}</span>
                    {win.pinned && (
                      <>
                        <span className="text-[#71717a]" aria-hidden="true">·</span>
                        <span className="text-amber-300/90">Pinned</span>
                      </>
                    )}
                  </div>
                </div>

                <h2 className="font-display text-base font-semibold leading-snug text-[#f4f4f5]">
                  {win.title}
                </h2>

                {win.hardContext && (
                  <p className="text-sm leading-relaxed text-[#a1a1aa]">
                    {win.hardContext}
                  </p>
                )}

                {win.proofNote && (
                  <p className="text-xs leading-relaxed text-[#71717a]">
                    Proof: {win.proofNote}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => onTogglePin(win.id)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    win.pinned
                      ? 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/20'
                      : 'text-[#a1a1aa] hover:bg-white/[0.06] hover:text-[#f4f4f5]'
                  }`}
                >
                  {win.pinned ? (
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

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditWin(win)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === win.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteWin(win.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#f4f4f5] hover:bg-white/20 whitespace-nowrap shrink-0"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] rounded-full px-2.5 py-1 text-xs text-[#71717a] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(win.id)}
                      aria-label={`Delete "${win.title}"`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
