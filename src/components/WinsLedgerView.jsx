import { useMemo, useState } from 'react';
import { Search, Pin, PinOff, Pencil, Trash2, Plus, ChevronDown, ChevronUp } from 'lucide-react';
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
  const [expandedId, setExpandedId] = useState(null);

  const monthCount = useMemo(() => {
    const now = new Date();
    const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return wins.filter((w) => (w.date || '').startsWith(prefix)).length;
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
            Wins Ledger
          </h1>
          <span className="font-mono-num text-xs text-[#71717a]">
            {wins.length} total · {monthCount} this month
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenLogWin}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white/[0.08] px-4 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.14] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Log Win</span>
        </button>
      </div>

      {/* Search & Category Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search wins..."
            aria-label="Search wins"
            className="w-full rounded-full border border-white/[0.08] bg-[#111114] py-2 pl-10 pr-4 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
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
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
            {wins.length === 0 ? 'No wins logged yet' : 'No matching wins'}
          </p>
          <p className="mx-auto max-w-sm text-xs text-[#a1a1aa]">
            {wins.length === 0
              ? 'Save one small victory so Anchor can remind you on harder days.'
              : 'Try clearing the search or category filter.'}
          </p>
          <div className="pt-1">
            {wins.length === 0 ? (
              <button
                type="button"
                onClick={onOpenLogWin}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap"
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
                className="min-h-[38px] rounded-full bg-white/[0.07] px-4 py-1.5 text-xs font-medium text-[#f4f4f5] hover:bg-white/[0.12] whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredWins.map((win) => {
            const hasDetails = Boolean(win.hardContext || win.proofNote);
            const isExpanded = expandedId === win.id;
            return (
              <article
                key={win.id}
                className={`rounded-2xl border bg-[#111114] p-4 sm:p-5 transition-colors hover:bg-[#16161b] ${
                  win.pinned ? 'border-amber-400/30' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#71717a]">
                      <span className="font-medium text-amber-200/90">{win.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{win.date}</span>
                      {win.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300/90">Pinned</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-base font-semibold leading-snug text-[#f4f4f5]">
                      {win.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1">
                    <button
                      type="button"
                      onClick={() => onTogglePin(win.id)}
                      aria-label={win.pinned ? 'Unpin win' : 'Pin win'}
                      title={win.pinned ? 'Unpin' : 'Pin'}
                      className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full transition-colors ${
                        win.pinned
                          ? 'text-amber-200 hover:bg-amber-400/15'
                          : 'text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]'
                      }`}
                    >
                      {win.pinned ? (
                        <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditWin(win)}
                      aria-label={`Edit "${win.title}"`}
                      title="Edit"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {confirmDeleteId === win.id ? (
                      <div className="flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteWin(win.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[32px] rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-[#f4f4f5] hover:bg-white/25 whitespace-nowrap"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[32px] rounded-full px-2 py-1 text-xs text-[#71717a] hover:text-[#f4f4f5]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(win.id)}
                        aria-label={`Delete "${win.title}"`}
                        title="Delete"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {hasDetails && (
                  <div className="mt-2.5">
                    {!isExpanded && win.hardContext && (
                      <p className="line-clamp-1 text-xs text-[#a1a1aa]">
                        {win.hardContext}
                      </p>
                    )}

                    {isExpanded && (
                      <div className="space-y-1.5 border-t border-white/[0.06] pt-2.5">
                        {win.hardContext && (
                          <p className="text-xs leading-relaxed text-[#a1a1aa]">
                            {win.hardContext}
                          </p>
                        )}
                        {win.proofNote && (
                          <p className="text-xs leading-relaxed text-[#71717a]">
                            Proof: {win.proofNote}
                          </p>
                        )}
                      </div>
                    )}

                    {(win.proofNote || (win.hardContext && win.hardContext.length > 65)) && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : win.id)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3 w-3" aria-hidden="true" />
                            <span>Less</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            <span>Details</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
