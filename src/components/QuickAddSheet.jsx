import { useEffect } from 'react';
import { Award, Moon, CheckSquare, HeartHandshake, X } from 'lucide-react';

export default function QuickAddSheet({
  isOpen,
  onClose,
  onLogWin,
  onWrapUp,
  onAddTask,
  onAddPlan,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = [
    {
      label: 'Log a Win',
      detail: 'Record progress, a boundary, or purposeful rest',
      Icon: Award,
      onClick: () => {
        onClose();
        onLogWin();
      },
    },
    {
      label: 'Evening Wrap-Up',
      detail: '2-minute closeout before resting tonight',
      Icon: Moon,
      onClick: () => {
        onClose();
        onWrapUp();
      },
    },
    {
      label: 'Add a Task',
      detail: 'Tag energy needed and one smallest step',
      Icon: CheckSquare,
      onClick: () => {
        onClose();
        onAddTask();
      },
    },
    {
      label: 'Add Shared Life Plan',
      detail: 'Plan a milestone or horizon with your partner',
      Icon: HeartHandshake,
      onClick: () => {
        onClose();
        onAddPlan();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id="quick-add-title" className="font-display text-base font-semibold text-[#f4f4f5]">
            Quick Capture
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick capture"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 divide-y divide-white/[0.06]">
          {actions.map((item) => {
            const ActionIcon = item.Icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex min-h-[56px] w-full items-center gap-3.5 rounded-lg px-2 py-3 text-left transition-colors hover:bg-white/[0.04]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-[#d4d4d8]">
                  <ActionIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-[#f4f4f5]">{item.label}</span>
                  <span className="block text-xs text-[#71717a] truncate">{item.detail}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
