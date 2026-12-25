import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CheckSquare,
  HeartHandshake,
  Moon,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  wins,
  tasks,
  plans,
  onSelectTab,
  onStartFocus,
  onLogWin,
  onWrapUp,
  onOpenReminders,
  onOpenSettings,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    setQuery('');
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const quickActions = [
      {
        id: 'act_log_win',
        label: 'Log a Win',
        sub: 'Action',
        Icon: Plus,
        run: () => {
          onClose();
          onLogWin();
        },
      },
      {
        id: 'act_wrapup',
        label: 'Evening Wrap-Up',
        sub: 'Action',
        Icon: Moon,
        run: () => {
          onClose();
          onWrapUp();
        },
      },
      {
        id: 'nav_today',
        label: 'Go to Today',
        sub: 'View',
        Icon: Sun,
        run: () => {
          onClose();
          onSelectTab('today');
        },
      },
      {
        id: 'nav_wins',
        label: 'Go to Wins Ledger',
        sub: 'View',
        Icon: Award,
        run: () => {
          onClose();
          onSelectTab('wins');
        },
      },
      {
        id: 'nav_tasks',
        label: 'Go to Tasks',
        sub: 'View',
        Icon: CheckSquare,
        run: () => {
          onClose();
          onSelectTab('tasks');
        },
      },
      {
        id: 'nav_shared',
        label: 'Go to Together',
        sub: 'View',
        Icon: HeartHandshake,
        run: () => {
          onClose();
          onSelectTab('shared');
        },
      },
      {
        id: 'act_reminders',
        label: 'Daily Reminders',
        sub: 'Preferences',
        Icon: Bell,
        run: () => {
          onClose();
          onOpenReminders();
        },
      },
      {
        id: 'act_settings',
        label: 'Account & Settings',
        sub: 'Preferences',
        Icon: SlidersHorizontal,
        run: () => {
          onClose();
          onOpenSettings();
        },
      },
    ];

    const taskItems = (tasks || [])
      .filter((t) => t.status === 'todo')
      .map((task) => ({
        id: `task_${task.id}`,
        label: `Focus: ${task.title}`,
        sub: `Task · ${task.energyNeeded}`,
        Icon: Play,
        run: () => {
          onClose();
          onStartFocus(task);
        },
      }));

    const winItems = (wins || []).slice(0, 12).map((win) => ({
      id: `win_${win.id}`,
      label: win.title,
      sub: `Win · ${win.category}`,
      Icon: Award,
      run: () => {
        onClose();
        onSelectTab('wins');
      },
    }));

    const planItems = (plans || []).slice(0, 10).map((plan) => ({
      id: `plan_${plan.id}`,
      label: plan.title,
      sub: `Shared Plan · ${plan.horizon}`,
      Icon: HeartHandshake,
      run: () => {
        onClose();
        onSelectTab('shared');
      },
    }));

    const pool = [...taskItems, ...quickActions, ...winItems, ...planItems];
    if (!q) {
      return [...quickActions.slice(0, 4), ...taskItems.slice(0, 4)];
    }

    return pool
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [
    query,
    wins,
    tasks,
    plans,
    onClose,
    onLogWin,
    onWrapUp,
    onSelectTab,
    onStartFocus,
    onOpenReminders,
    onOpenSettings,
  ]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (items[0]) {
      items[0].run();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump and Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111114] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#71717a]" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a task, win, plan, or action..."
            className="min-w-0 flex-1 bg-transparent text-sm text-[#f4f4f5] placeholder-[#71717a] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="max-h-[55dvh] overflow-y-auto divide-y divide-white/[0.05] p-1.5">
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[#71717a]">
              No matching actions or items.
            </p>
          ) : (
            items.map((item) => {
              const IconComp = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.run}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <IconComp className="h-3.5 w-3.5 shrink-0 text-amber-200/80" aria-hidden="true" />
                    <span className="truncate text-sm font-medium text-[#f4f4f5]">
                      {item.label}
                    </span>
                  </span>
                  <span className="text-xs text-[#71717a] whitespace-nowrap shrink-0">
                    {item.sub}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
