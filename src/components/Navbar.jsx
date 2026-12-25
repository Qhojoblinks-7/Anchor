import {
  Plus,
  Moon,
  SlidersHorizontal,
  Sun,
  Award,
  CheckSquare,
  HeartHandshake,
  Bell,
  BellRing,
  Search,
} from 'lucide-react';

const NAV_TABS = [
  { id: 'today', label: 'Today', mobileLabel: 'Today', Icon: Sun },
  { id: 'wins', label: 'Wins', mobileLabel: 'Wins', Icon: Award },
  { id: 'tasks', label: 'Tasks', mobileLabel: 'Tasks', Icon: CheckSquare },
  { id: 'shared', label: 'Together', mobileLabel: 'Together', Icon: HeartHandshake },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  onOpenLogWin,
  onOpenWrapUp,
  onOpenQuickAdd,
  onOpenSettings,
  onOpenReminders,
  onOpenQuickJump,
  remindersEnabled,
  user,
  authReady,
}) {
  const leftTabs = NAV_TABS.slice(0, 2);
  const rightTabs = NAV_TABS.slice(2);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#09090b]/92 pt-safe backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16 lg:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('today')}
            className="font-display text-base font-semibold tracking-tight text-[#f4f4f5] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0"
          >
            Anchor
          </button>

          {/* Zone 2: Clean typographic navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#f4f4f5]'
                      : 'text-[#71717a] hover:text-[#d4d4d8]'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[20px] h-px bg-[#f4f4f5]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Minimal utility controls + single primary action */}
          <div className="flex items-center gap-1 shrink-0">
            {onOpenQuickJump && (
              <button
                type="button"
                onClick={onOpenQuickJump}
                aria-label="Search and quick jump (Command+K)"
                title="Search (⌘K)"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.04] hover:text-[#f4f4f5] shrink-0"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWrapUp}
              aria-label="Evening Wrap-Up"
              title="Evening Wrap-Up"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.04] hover:text-[#f4f4f5] shrink-0"
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReminders}
              aria-label={remindersEnabled ? 'Daily reminders (active)' : 'Daily reminders'}
              title={remindersEnabled ? 'Daily reminders active' : 'Daily reminders'}
              className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors shrink-0 ${
                remindersEnabled
                  ? 'text-[#f4f4f5] hover:bg-white/[0.04]'
                  : 'text-[#71717a] hover:bg-white/[0.04] hover:text-[#f4f4f5]'
              }`}
            >
              {remindersEnabled ? (
                <BellRing className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bell className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Account and settings"
              title="Account and settings"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-2 rounded-lg px-2 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.04] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
            >
              {authReady && user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              )}
              {authReady && user && (
                <span className="hidden xl:inline max-w-[84px] truncate text-[#a1a1aa]">
                  {user.displayName?.split(' ')[0]}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLogWin}
              className="hidden lg:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white whitespace-nowrap shrink-0 ml-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Win</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Thumb-Zone Bottom Dock (active below lg / 1024px) */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#09090b]/95 pb-safe backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1.5 py-1.5">
          {leftTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 transition-colors active:scale-[0.95] whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#f4f4f5]' : 'text-[#71717a] hover:text-[#a1a1aa]'
                }`}
              >
                <TabIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight">
                  {tab.mobileLabel}
                </span>
              </button>
            );
          })}

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenQuickAdd}
              aria-label="Quick capture win, task, or wrap-up"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f4f4f5] text-[#09090b] transition-transform active:scale-[0.93] hover:bg-white"
            >
              <Plus className="h-5 w-5 stroke-[2.25]" aria-hidden="true" />
            </button>
          </div>

          {rightTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 transition-colors active:scale-[0.95] whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#f4f4f5]' : 'text-[#71717a] hover:text-[#a1a1aa]'
                }`}
              >
                <TabIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight">
                  {tab.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
