import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
  Pencil,
  Play,
  Plus,
  X,
} from 'lucide-react';
import WinsReminderBanner from './WinsReminderBanner.jsx';
import FocusSessionPanel, { getAdaptiveMinutes } from './FocusSessionPanel.jsx';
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

function getGreetingPrefix() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Quiet evening';
}

function formatTodayHeader() {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function TodayView({
  user,
  wins,
  tasks,
  checkIns,
  selectedEnergy,
  onChangeEnergy,
  onRunCheckIn,
  onTogglePinWin,
  onAddTask,
  onCompleteTask,
  onDeferTask,
  onUpdateSmallestStep,
  onOpenLogWin,
  onNavigateTasks,
  dueReminder,
  onDismissDueReminder,
  onTriggerReminderAction,
  activeFocusTask,
  onChangeFocusTask,
}) {
  const [selectedMood, setSelectedMood] = useState('');
  const [blockerText, setBlockerText] = useState('');
  const [showContextFields, setShowContextFields] = useState(false);
  const [latestResponse, setLatestResponse] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [localFocusTask, setLocalFocusTask] = useState(null);

  const focusTask = activeFocusTask !== undefined ? activeFocusTask : localFocusTask;
  const setFocusTask = onChangeFocusTask || setLocalFocusTask;

  const [expandedTaskId, setExpandedTaskId] = useState(null);
  const [stepDraft, setStepDraft] = useState('');
  const [addingInlineTask, setAddingInlineTask] = useState(false);
  const [inlineTaskTitle, setInlineTaskTitle] = useState('');

  const energyMeta = ENERGY_SCALE.find((e) => e.value === selectedEnergy) || ENERGY_SCALE[2];
  const adaptiveMinutes = getAdaptiveMinutes(selectedEnergy);
  const firstName = user?.displayName?.split(' ')[0] || '';
  const doneCount = useMemo(() => tasks.filter((t) => t.status === 'done').length, [tasks]);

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

  const handleInlineTaskSubmit = (e) => {
    e.preventDefault();
    const clean = inlineTaskTitle.trim();
    if (!clean || !onAddTask) return;
    const defaultEnergy = selectedEnergy <= 2 ? 'Low' : selectedEnergy === 3 ? 'Medium' : 'High';
    onAddTask({
      title: clean,
      category: 'Build',
      energyNeeded: defaultEnergy,
      smallestStep: '',
    });
    setInlineTaskTitle('');
    setAddingInlineTask(false);
  };

  const recentCheckIns = checkIns.slice(0, 5);
  const displayedResponse = latestResponse ? latestResponse.response : null;

  return (
    <div className="space-y-7">
      {/* Minimal editorial header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5] sm:text-[26px]">
          {getGreetingPrefix()}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="font-mono-num text-xs text-[#71717a]">
          {formatTodayHeader()}
          {doneCount > 0 ? ` · ${doneCount} completed` : ''}
        </p>
      </div>

      {dueReminder && (
        <aside
          aria-label="Daily reminder"
          className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.1] bg-[#111114] px-4 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Bell className="h-4 w-4 shrink-0 text-[#a1a1aa]" aria-hidden="true" />
            <p className="truncate text-xs font-medium text-[#f4f4f5]">{dueReminder.title}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onTriggerReminderAction(dueReminder.slot)}
              className="inline-flex min-h-[34px] items-center rounded-lg bg-[#f4f4f5] px-3 py-1 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white whitespace-nowrap"
            >
              {dueReminder.actionLabel}
            </button>
            <button
              type="button"
              onClick={() => onDismissDueReminder(dueReminder.slot)}
              aria-label="Dismiss reminder for today"
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5]"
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

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left column: Energy Check-In */}
        <section
          className={`space-y-5 transition-opacity duration-300 lg:col-span-7 ${
            focusTask ? 'opacity-55 hover:opacity-100' : ''
          }`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-medium tracking-tight text-[#f4f4f5]">
              How&apos;s your energy right now?
            </h2>
            <span className="text-xs text-[#71717a]">{energyMeta.hint}</span>
          </div>

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <div
              className="grid grid-cols-5 gap-1 rounded-xl border border-white/[0.08] bg-[#111114]/60 p-1"
              role="group"
              aria-label="Energy level"
            >
              {ENERGY_SCALE.map((item) => {
                const active = selectedEnergy === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onChangeEnergy(item.value)}
                    aria-pressed={active}
                    className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg px-1.5 py-2 text-center transition-colors ${
                      active
                        ? 'bg-[#f4f4f5] text-[#09090b]'
                        : 'text-[#71717a] hover:bg-white/[0.04] hover:text-[#e4e4e7]'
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

            {showContextFields && (
              <div className="space-y-3 pt-1">
                <div
                  className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap"
                  role="group"
                  aria-label="Optional mood"
                >
                  {MOOD_OPTIONS.map((mood) => {
                    const active = selectedMood === mood;
                    return (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => setSelectedMood(active ? '' : mood)}
                        aria-pressed={active}
                        className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#f4f4f5] text-[#09090b]'
                            : 'border border-white/[0.08] text-[#a1a1aa] hover:border-white/20 hover:text-[#f4f4f5]'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>

                <label htmlFor="blocker-input" className="sr-only">
                  Optional blocker note
                </label>
                <input
                  id="blocker-input"
                  type="text"
                  value={blockerText}
                  onChange={(e) => setBlockerText(e.target.value)}
                  placeholder="Optional: what's weighing on you or blocking momentum?"
                  className="w-full rounded-lg border border-white/[0.08] bg-transparent px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] transition-colors focus:border-white/25 focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowContextFields((prev) => !prev)}
                aria-expanded={showContextFields}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-1 py-1 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
              >
                {showContextFields ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide mood &amp; note</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Add mood or blocker
                      {selectedMood ? ` · ${selectedMood}` : ''}
                    </span>
                  </>
                )}
              </button>

              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white whitespace-nowrap shrink-0"
              >
                <span>Check In</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </form>

          {displayedResponse && (
            <div className="space-y-3 border-t border-white/[0.07] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#a1a1aa]">Your approach</span>
                <button
                  type="button"
                  onClick={() => setLatestResponse(null)}
                  aria-label="Dismiss guidance"
                  className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#f4f4f5]">
                {displayedResponse.validation}
              </p>
              <p className="text-sm leading-relaxed text-[#d4d4d8]">
                <span className="font-medium text-amber-200/90">Next: </span>
                {displayedResponse.nextApproach}
              </p>
              {displayedResponse.winReminder && (
                <p className="text-xs leading-relaxed text-[#71717a]">
                  {displayedResponse.winReminder}
                </p>
              )}

              {focusTasks[0] && !focusTask && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setFocusTask(focusTasks[0])}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.05]"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>
                      Start {adaptiveMinutes}m on &ldquo;{focusTasks[0].title}&rdquo;
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {recentCheckIns.length > 0 && (
            <div className="border-t border-white/[0.07] pt-3">
              <button
                type="button"
                onClick={() => setHistoryOpen((prev) => !prev)}
                aria-expanded={historyOpen}
                className="flex min-h-[36px] w-full items-center justify-between py-1 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
              >
                <span>
                  Past check-ins <span className="font-mono-num">({recentCheckIns.length})</span>
                </span>
                {historyOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {historyOpen && (
                <div className="mt-2 divide-y divide-white/[0.06]">
                  {recentCheckIns.map((entry) => {
                    const entryLabel =
                      ENERGY_SCALE.find((e) => e.value === entry.energy)?.label || 'Steady';
                    return (
                      <div key={entry.id} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#71717a]">
                          <span className="font-mono-num text-[#a1a1aa]">
                            {entry.energy}/5 ({entryLabel})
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
                        <p className="text-xs leading-relaxed text-[#a1a1aa]">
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

        {/* Right column: Focused Task Queue + Adaptive Focus Timer (whitespace & hairline, zero outer card box) */}
        <section className="space-y-4 border-t border-white/[0.07] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-white/[0.07] lg:pl-8 lg:pt-0">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-medium tracking-tight text-[#f4f4f5]">
                Best Approach Focus
              </h2>
              <p className="font-mono-num text-xs text-[#71717a]">
                {energyMeta.label} energy · {adaptiveMinutes}m blocks
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateTasks}
              className="rounded-lg px-2 py-1 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
            >
              All tasks
            </button>
          </div>

          {focusTask && (
            <FocusSessionPanel
              task={focusTask}
              initialMinutes={adaptiveMinutes}
              onCompleteTask={onCompleteTask}
              onClose={() => setFocusTask(null)}
            />
          )}

          <div className="divide-y divide-white/[0.06]">
            {focusTasks.length === 0 ? (
              <div className="border-t border-white/[0.07] pt-4 space-y-3">
                <p className="text-xs leading-relaxed text-[#a1a1aa]">
                  {selectedEnergy <= 2
                    ? 'No Low-energy tasks waiting right now. Real rest counts.'
                    : 'No open tasks match this energy level.'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingInlineTask(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.05] whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add task</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateTasks}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5] whitespace-nowrap"
                  >
                    Open Tasks
                  </button>
                </div>
              </div>
            ) : (
              focusTasks.map((task) => {
                const isExpanded = expandedTaskId === task.id;
                const isFocusing = focusTask?.id === task.id;
                return (
                  <div key={task.id} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => onCompleteTask(task)}
                        aria-label={`Mark "${task.title}" as done`}
                        className="-ml-2 -mt-2 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-[0.9] group"
                      >
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white/25 bg-transparent text-transparent transition-colors group-hover:border-[#f4f4f5] group-hover:text-[#f4f4f5]">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-medium leading-snug text-[#f4f4f5]">
                          {task.title}
                        </p>
                        <p className="text-xs text-[#71717a] truncate">
                          {task.category}
                          {task.smallestStep && !isExpanded ? ` · ${task.smallestStep}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0 -mr-1.5">
                        <button
                          type="button"
                          onClick={() => setFocusTask(isFocusing ? null : task)}
                          aria-label={isFocusing ? `Close focus timer for "${task.title}"` : `Start ${adaptiveMinutes}m focus on "${task.title}"`}
                          title={isFocusing ? 'Close timer' : `Start ${adaptiveMinutes}m focus`}
                          className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
                            isFocusing
                              ? 'bg-white/[0.08] text-amber-200'
                              : 'text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBreakdown(task)}
                          aria-label={isExpanded ? 'Close step editor' : 'Break down smallest step'}
                          title={isExpanded ? 'Close' : 'Break down'}
                          className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
                            isExpanded
                              ? 'bg-white/[0.08] text-[#f4f4f5]'
                              : 'text-[#71717a] hover:bg-white/[0.05] hover:text-[#f4f4f5]'
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeferTask(task.id)}
                          aria-label={`Defer "${task.title}"`}
                          title="Defer"
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5]"
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-2.5 pl-8 space-y-2">
                        <input
                          id={`step-${task.id}`}
                          type="text"
                          value={stepDraft}
                          onChange={(e) => setStepDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setExpandedTaskId(null);
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveStep(task.id);
                            }
                          }}
                          aria-label="Smallest first step"
                          placeholder="Smallest step (e.g., Open doc and write 1 heading)"
                          className="w-full rounded-lg border border-white/[0.1] bg-transparent px-3 py-2 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveStep(task.id)}
                            className="min-h-[32px] rounded-lg bg-[#f4f4f5] px-3.5 py-1 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white whitespace-nowrap"
                          >
                            Save Step
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedTaskId(null)}
                            className="min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5] whitespace-nowrap"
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

          {addingInlineTask ? (
            <form onSubmit={handleInlineTaskSubmit} className="flex items-center gap-2 border-t border-white/[0.06] pt-3">
              <input
                type="text"
                autoFocus
                value={inlineTaskTitle}
                onChange={(e) => setInlineTaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setAddingInlineTask(false);
                    setInlineTaskTitle('');
                  }
                }}
                aria-label="New task title"
                placeholder="Quick task for right now..."
                className="min-w-0 flex-1 rounded-lg border border-white/[0.1] bg-transparent px-3 py-1.5 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[34px] rounded-lg bg-[#f4f4f5] px-3.5 py-1 text-xs font-semibold text-[#09090b] hover:bg-white whitespace-nowrap"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingInlineTask(false);
                  setInlineTaskTitle('');
                }}
                aria-label="Cancel adding task"
                className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-[#71717a] hover:text-[#f4f4f5]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          ) : (
            focusTasks.length > 0 && (
              <div className="border-t border-white/[0.06] pt-2.5">
                <button
                  type="button"
                  onClick={() => setAddingInlineTask(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-1 py-1 text-xs font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add task</span>
                </button>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}
