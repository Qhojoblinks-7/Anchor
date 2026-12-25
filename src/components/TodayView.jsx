import { useMemo, useState } from 'react';
import { Bell, Check, ChevronDown, ChevronUp, ArrowRight, Clock, Pencil, X } from 'lucide-react';
import WinsReminderBanner from './WinsReminderBanner.jsx';
import { ENERGY_SCALE, MOOD_OPTIONS } from '../data/seedData.js';

function formatCheckInTime(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export default function TodayView({
  wins,
  tasks,
  checkIns,
  selectedEnergy,
  onChangeEnergy,
  onRunCheckIn,
  onTogglePinWin,
  onCompleteTask,
  onDeferTask,
  onUpdateSmallestStep,
  onOpenLogWin,
  onNavigateTasks,
  dueReminder,
  onDismissDueReminder,
  onTriggerReminderAction,
}) {
  const [selectedMood, setSelectedMood] = useState('');
  const [blockerText, setBlockerText] = useState('');
  const [latestResponse, setLatestResponse] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Inline "Break it down" state per task
  const [expandedTaskId, setExpandedTaskId] = useState(null);
  const [stepDraft, setStepDraft] = useState('');

  const energyMeta = ENERGY_SCALE.find((e) => e.value === selectedEnergy) || ENERGY_SCALE[2];

  // Dynamically match focus tasks to current energy
  const focusTasks = useMemo(() => {
    const todo = tasks.filter((t) => t.status === 'todo');
    if (selectedEnergy <= 2) {
      return todo.filter((t) => t.energyNeeded === 'Low').slice(0, 1);
    }
    if (selectedEnergy === 3) {
      const mediumFirst = todo.filter((t) => t.energyNeeded === 'Medium');
      const lowNext = todo.filter((t) => t.energyNeeded === 'Low');
      return [...mediumFirst, ...lowNext].slice(0, 2);
    }
    // Energy 4-5: prioritize High and Medium
    const highFirst = todo.filter((t) => t.energyNeeded === 'High');
    const mediumNext = todo.filter((t) => t.energyNeeded === 'Medium');
    return [...highFirst, ...mediumNext].slice(0, 3);
  }, [tasks, selectedEnergy]);

  const handleSubmitCheckIn = (e) => {
    e.preventDefault();
    const created = onRunCheckIn({
      energy: selectedEnergy,
      mood: selectedMood,
      blocker: blockerText.trim(),
    });
    setLatestResponse(created);
    setBlockerText('');
  };

  const handleToggleBreakdown = (task) => {
    if (expandedTaskId === task.id) {
      setExpandedTaskId(null);
      setStepDraft('');
    } else {
      setExpandedTaskId(task.id);
      setStepDraft(task.smallestStep || '');
    }
  };

  const handleSaveStep = (taskId) => {
    onUpdateSmallestStep(taskId, stepDraft.trim());
    setExpandedTaskId(null);
    setStepDraft('');
  };

  const recentCheckIns = checkIns.slice(0, 5);
  const displayedResponse = latestResponse ? latestResponse.response : null;

  return (
    <div className="space-y-6">
      {dueReminder && (
        <aside
          aria-label="Daily reminder"
          className="flex flex-col gap-3 rounded-2xl border border-amber-400/20 bg-[#111114] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-200">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[#f4f4f5]">{dueReminder.title}</p>
              <p className="text-xs leading-relaxed text-[#a1a1aa]">{dueReminder.body}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => onTriggerReminderAction(dueReminder.slot)}
              className="inline-flex min-h-[36px] items-center rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap"
            >
              {dueReminder.actionLabel}
            </button>
            <button
              type="button"
              onClick={() => onDismissDueReminder(dueReminder.slot)}
              aria-label="Dismiss reminder for today"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}

      <WinsReminderBanner
        wins={wins}
        selectedEnergy={selectedEnergy}
        onTogglePin={onTogglePinWin}
        onOpenLogWin={onOpenLogWin}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Open canvas Empathy-First Check-In (no redundant heavy box) */}
        <section className="space-y-5 lg:col-span-7 lg:pt-1">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold tracking-tight text-[#f4f4f5] sm:text-2xl">
              How is your energy right now?
            </h1>
            <p className="text-sm text-[#a1a1aa]">
              Start with where you actually are—Anchor adjusts expectations and pacing around it.
            </p>
          </div>

          <form onSubmit={handleSubmitCheckIn} className="space-y-5">
            {/* Energy 1-5 segmented strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#a1a1aa]">Current energy</span>
                <span className="text-[#71717a]">{energyMeta.hint}</span>
              </div>
              <div
                className="grid grid-cols-5 gap-1.5 rounded-2xl bg-[#111114] p-1.5"
                role="group"
                aria-label="Energy level"
              >
                {ENERGY_SCALE.map((item) => {
                  const active = selectedEnergy === item.value;
                  const activeAccent =
                    item.value <= 2
                      ? 'bg-gradient-to-b from-teal-400/20 to-sky-500/15 text-[#f4f4f5] ring-1 ring-teal-400/35'
                      : item.value === 3
                        ? 'bg-gradient-to-b from-amber-400/20 to-orange-500/15 text-[#f4f4f5] ring-1 ring-amber-400/35'
                        : 'bg-gradient-to-b from-indigo-400/20 to-emerald-500/15 text-[#f4f4f5] ring-1 ring-indigo-400/35';

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => onChangeEnergy(item.value)}
                      aria-pressed={active}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center transition-transform active:scale-[0.95] ${
                        active
                          ? activeAccent
                          : 'text-[#a1a1aa] hover:bg-white/[0.04] hover:text-[#f4f4f5]'
                      }`}
                    >
                      <span className="font-mono-num text-sm font-semibold">{item.value}</span>
                      <span className="mt-0.5 text-[11px] font-medium whitespace-nowrap truncate max-w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Mood selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#a1a1aa]">Mood (optional)</span>
                {selectedMood && (
                  <button
                    type="button"
                    onClick={() => setSelectedMood('')}
                    className="rounded-full px-2 py-0.5 text-[#71717a] transition-colors hover:text-[#f4f4f5]"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap" role="group" aria-label="Optional mood">
                {MOOD_OPTIONS.map((mood) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setSelectedMood(active ? '' : mood)}
                      aria-pressed={active}
                      className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-transform active:scale-[0.96] whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#f4f4f5] text-[#050507] font-semibold'
                          : 'bg-[#111114] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                      }`}
                    >
                      {mood}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional 1-line blocker input */}
            <div className="space-y-2">
              <label htmlFor="blocker-input" className="block text-xs font-medium text-[#a1a1aa]">
                What&apos;s weighing on you or blocking momentum? (optional)
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="blocker-input"
                  type="text"
                  value={blockerText}
                  onChange={(e) => setBlockerText(e.target.value)}
                  placeholder="e.g., Too many open tabs, low sleep, or unclear first step"
                  className="min-w-0 flex-1 rounded-full border border-white/[0.08] bg-[#111114] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] transition-colors focus:border-white/25 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#f4f4f5] px-5 py-2.5 text-xs font-semibold text-[#050507] transition-transform active:scale-[0.97] hover:bg-amber-200 whitespace-nowrap shrink-0"
                >
                  <span>Get Best Approach</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          {/* 3-Part Empathetic Response */}
          {displayedResponse && (
            <div className="border-t border-white/[0.08] pt-5 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-teal-300/90">1. Validate First</p>
                <p className="text-sm leading-relaxed text-[#f4f4f5]">
                  {displayedResponse.validation}
                </p>
              </div>

              <div className="border-t border-white/[0.06] pt-3.5 space-y-1">
                <p className="text-xs font-medium text-amber-300/90">2. Ground with a Win</p>
                <p className="text-sm leading-relaxed text-[#e4e4e7]">
                  {displayedResponse.winReminder}
                </p>
              </div>

              <div className="border-t border-white/[0.06] pt-3.5 space-y-1">
                <p className="text-xs font-medium text-indigo-300/90">3. Best Next Approach</p>
                <p className="text-sm leading-relaxed text-[#f4f4f5]">
                  {displayedResponse.nextApproach}
                </p>
              </div>
            </div>
          )}

          {/* Collapsible Recent Check-Ins */}
          {recentCheckIns.length > 0 && (
            <div className="border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => setHistoryOpen((prev) => !prev)}
                aria-expanded={historyOpen}
                className="flex min-h-[40px] w-full items-center justify-between py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:text-[#f4f4f5]"
              >
                <span>
                  Recent Check-Ins <span className="font-mono-num text-[#71717a]">({recentCheckIns.length})</span>
                </span>
                {historyOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#71717a]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#71717a]" aria-hidden="true" />
                )}
              </button>

              {historyOpen && (
                <div className="mt-3 divide-y divide-white/[0.06]">
                  {recentCheckIns.map((entry) => {
                    const entryLabel =
                      ENERGY_SCALE.find((e) => e.value === entry.energy)?.label || 'Steady';
                    return (
                      <div key={entry.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#71717a]">
                          <span className="font-mono-num text-[#a1a1aa]">
                            Energy {entry.energy}/5 ({entryLabel})
                          </span>
                          {entry.mood && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#a1a1aa]">{entry.mood}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{formatCheckInTime(entry.timestamp)}</span>
                        </div>
                        {entry.blocker && (
                          <p className="text-xs text-[#a1a1aa]">
                            Note: {entry.blocker}
                          </p>
                        )}
                        <p className="text-xs leading-relaxed text-[#71717a]">
                          {entry.response.nextApproach}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right column: Single clean surface for "Best Approach Focus" with flat hairline rows */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold tracking-tight text-[#f4f4f5]">
                Best Approach Focus
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                {selectedEnergy <= 2
                  ? 'One small win or real rest is enough today.'
                  : selectedEnergy === 3
                    ? 'Filtered to 1–2 steady tasks that fit moderate energy.'
                    : 'Up to 3 higher-leverage tasks matched to focused bandwidth.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateTasks}
              className="rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>

          <div className="mt-4 divide-y divide-white/[0.06]">
            {focusTasks.length === 0 ? (
              <div className="border-t border-white/[0.08] pt-5 space-y-3">
                <p className="text-sm text-[#a1a1aa]">
                  {selectedEnergy <= 2
                    ? 'No Low-energy tasks are waiting in your queue right now. Take real rest—that counts too.'
                    : 'No open tasks match this energy lane right now.'}
                </p>
                <button
                  type="button"
                  onClick={onNavigateTasks}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0"
                >
                  Open All Tasks
                </button>
              </div>
            ) : (
              focusTasks.map((task) => {
                const isExpanded = expandedTaskId === task.id;
                return (
                  <div key={task.id} className="py-4 first:pt-2 last:pb-1">
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => onCompleteTask(task)}
                        aria-label={`Mark "${task.title}" as done`}
                        className="-ml-2 -mt-2 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-[0.9] group"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-transparent text-transparent transition-colors group-hover:border-emerald-400/70 group-hover:bg-emerald-400/10 group-hover:text-emerald-300">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#71717a]">
                          <span className="text-[#a1a1aa]">{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.energyNeeded} energy</span>
                        </div>
                        <p className="text-sm font-medium leading-snug text-[#f4f4f5]">
                          {task.title}
                        </p>
                        {task.smallestStep && !isExpanded && (
                          <p className="text-xs leading-relaxed text-[#a1a1aa]">
                            Smallest step: {task.smallestStep}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action row — borderless pill buttons */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-8">
                      <button
                        type="button"
                        onClick={() => handleToggleBreakdown(task)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-transform active:scale-[0.96] hover:bg-white/[0.1] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>{isExpanded ? 'Close' : 'Break down'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeferTask(task.id)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>Defer</span>
                      </button>
                    </div>

                    {/* Expandable smallestStep editor */}
                    {isExpanded && (
                      <div className="mt-3 pl-8 space-y-2.5">
                        <label
                          htmlFor={`step-${task.id}`}
                          className="block text-xs font-medium text-[#a1a1aa]"
                        >
                          Make the first step tiny enough for right now:
                        </label>
                        <input
                          id={`step-${task.id}`}
                          type="text"
                          value={stepDraft}
                          onChange={(e) => setStepDraft(e.target.value)}
                          placeholder="e.g., Open the doc and write 1 rough heading"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveStep(task.id)}
                            className="min-h-[36px] rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0"
                          >
                            Save Step
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedTaskId(null)}
                            className="min-h-[36px] rounded-full px-3 py-1.5 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
