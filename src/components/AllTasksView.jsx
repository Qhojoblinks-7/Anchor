import { useMemo, useState } from 'react';
import { Plus, Check, RotateCcw, Clock, Pencil, Play, Trash2 } from 'lucide-react';
import { TASK_CATEGORIES, ENERGY_LEVELS } from '../data/seedData.js';

const STATUS_TABS = [
  { id: 'todo', label: 'Active' },
  { id: 'done', label: 'Completed' },
  { id: 'deferred', label: 'Deferred' },
];

export default function AllTasksView({
  tasks,
  onAddTask,
  onUpdateTask,
  onCompleteTask,
  onSetTaskStatus,
  onDeleteTask,
  onStartFocus,
}) {
  const [statusFilter, setStatusFilter] = useState('todo');
  const [energyFilter, setEnergyFilter] = useState('All');

  // Quick-add form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Build');
  const [energyNeeded, setEnergyNeeded] = useState('Medium');
  const [smallestStep, setSmallestStep] = useState('');
  const [showAddDetails, setShowAddDetails] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    category: 'Build',
    energyNeeded: 'Medium',
    smallestStep: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const counts = useMemo(() => {
    return {
      todo: tasks.filter((t) => t.status === 'todo').length,
      done: tasks.filter((t) => t.status === 'done').length,
      deferred: tasks.filter((t) => t.status === 'deferred').length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (task.status !== statusFilter) return false;
      if (energyFilter !== 'All' && task.energyNeeded !== energyFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, energyFilter]);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      category,
      energyNeeded,
      smallestStep: smallestStep.trim(),
    });
    setTitle('');
    setSmallestStep('');
    setShowAddDetails(false);
    setStatusFilter('todo');
  };

  const startEditing = (task) => {
    setEditingId(task.id);
    setEditDraft({
      title: task.title,
      category: task.category,
      energyNeeded: task.energyNeeded,
      smallestStep: task.smallestStep || '',
    });
  };

  const saveEdit = (taskId) => {
    if (!editDraft.title.trim()) return;
    onUpdateTask(taskId, {
      title: editDraft.title.trim(),
      category: editDraft.category,
      energyNeeded: editDraft.energyNeeded,
      smallestStep: editDraft.smallestStep.trim(),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
          Tasks
        </h1>
        <span className="font-mono-num text-xs text-[#71717a]">
          {counts.todo} active · {counts.done} done
        </span>
      </div>

      {/* Inline Quick-Add */}
      <form onSubmit={handleQuickAdd} className="space-y-2.5">
        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#111114] p-1.5 pl-4 transition-colors focus-within:border-white/25">
          <label htmlFor="quick-task-title" className="sr-only">
            Task title
          </label>
          <input
            id="quick-task-title"
            type="text"
            required
            value={title}
            onFocus={() => setShowAddDetails(true)}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task..."
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowAddDetails((prev) => !prev)}
            className="min-h-[36px] rounded-full px-3 py-1.5 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
          >
            {showAddDetails ? 'Less' : energyNeeded}
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] transition-transform active:scale-[0.96] hover:bg-amber-200 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        {showAddDetails && (
          <div className="grid grid-cols-1 gap-2 pt-0.5 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label htmlFor="quick-task-category" className="sr-only">
                Category
              </label>
              <select
                id="quick-task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-full border border-white/[0.08] bg-[#111114] px-3.5 py-2 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {TASK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="quick-task-energy" className="sr-only">
                Energy needed
              </label>
              <select
                id="quick-task-energy"
                value={energyNeeded}
                onChange={(e) => setEnergyNeeded(e.target.value)}
                className="w-full rounded-full border border-white/[0.08] bg-[#111114] px-3.5 py-2 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {ENERGY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl} energy
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-6">
              <label htmlFor="quick-task-step" className="sr-only">
                Smallest step (optional)
              </label>
              <input
                id="quick-task-step"
                type="text"
                value={smallestStep}
                onChange={(e) => setSmallestStep(e.target.value)}
                placeholder="Smallest starting step (optional)"
                className="w-full rounded-full border border-white/[0.08] bg-[#111114] px-4 py-2 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
            </div>
          </div>
        )}
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-full bg-[#111114] p-1 overflow-x-auto max-w-full no-scrollbar"
          role="group"
          aria-label="Filter tasks by status"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white/[0.12] text-[#f4f4f5]'
                    : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono-num ml-1 text-[#71717a]">{counts[tab.id]}</span>
              </button>
            );
          })}
        </div>

        <label htmlFor="energy-filter-select" className="sr-only">
          Filter by energy
        </label>
        <select
          id="energy-filter-select"
          value={energyFilter}
          onChange={(e) => setEnergyFilter(e.target.value)}
          className="min-h-[38px] rounded-full border border-white/[0.08] bg-[#111114] px-3.5 py-1.5 text-xs font-medium text-[#d4d4d8] focus:border-white/25 focus:outline-none"
        >
          <option value="All">All energy</option>
          {ENERGY_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl} energy
            </option>
          ))}
        </select>
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] divide-y divide-white/[0.06]">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-[#f4f4f5]">Nothing here right now</p>
            <p className="text-xs text-[#71717a]">
              {statusFilter === 'todo'
                ? 'Add a task above or widen the energy filter.'
                : statusFilter === 'done'
                  ? 'Completed tasks will show up here.'
                  : 'Deferred tasks wait here until you want them back.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isEditing = editingId === task.id;

            if (isEditing) {
              return (
                <form
                  key={task.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEdit(task.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="p-4 sm:p-5 space-y-3 bg-[#16161b] first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                    <input
                      type="text"
                      autoFocus
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                      className="sm:col-span-6 rounded-xl border border-white/[0.12] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] focus:border-white/30 focus:outline-none"
                    />
                    <select
                      value={editDraft.category}
                      onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value }))}
                      className="sm:col-span-3 rounded-xl border border-white/[0.12] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5] focus:border-white/30 focus:outline-none"
                    >
                      {TASK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <select
                      value={editDraft.energyNeeded}
                      onChange={(e) => setEditDraft((d) => ({ ...d, energyNeeded: e.target.value }))}
                      className="sm:col-span-3 rounded-xl border border-white/[0.12] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5] focus:border-white/30 focus:outline-none"
                    >
                      {ENERGY_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={editDraft.smallestStep}
                    onChange={(e) => setEditDraft((d) => ({ ...d, smallestStep: e.target.value }))}
                    placeholder="Smallest step"
                    className="w-full rounded-xl border border-white/[0.12] bg-[#09090b] px-3.5 py-2 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/30 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="min-h-[34px] rounded-full bg-[#f4f4f5] px-4 py-1 text-xs font-semibold text-[#050507] hover:bg-amber-200 whitespace-nowrap"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[34px] rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f5] whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#16161b] first:rounded-t-2xl last:rounded-b-2xl sm:px-5"
              >
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  {task.status === 'todo' ? (
                    <button
                      type="button"
                      onClick={() => onCompleteTask(task)}
                      aria-label={`Mark "${task.title}" done`}
                      className="-ml-2 -mt-2 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-[0.9] group"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/25 text-transparent transition-colors group-hover:border-emerald-400/70 group-hover:bg-emerald-400/10 group-hover:text-emerald-300">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  ) : task.status === 'done' ? (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'todo')}
                      aria-label={`Reopen "${task.title}"`}
                      className="-ml-2 -mt-2 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-[0.9]"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-400/15 text-emerald-300 transition-colors hover:bg-emerald-400/25">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="mr-2 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#71717a]"
                    >
                      <Clock className="h-3 w-3" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p
                      className={`text-sm font-medium ${
                        task.status === 'done' ? 'text-[#71717a] line-through' : 'text-[#f4f4f5]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-[#71717a] truncate">
                      {task.category} · {task.energyNeeded}
                      {task.smallestStep ? ` · ${task.smallestStep}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0 -mr-1.5">
                  {task.status === 'todo' && onStartFocus && (
                    <button
                      type="button"
                      onClick={() => onStartFocus(task)}
                      aria-label={`Start focus on "${task.title}"`}
                      title="Start focus"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-amber-200"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {task.status === 'todo' && (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'deferred')}
                      aria-label={`Defer "${task.title}"`}
                      title="Defer"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {(task.status === 'deferred' || task.status === 'done') && (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'todo')}
                      aria-label={task.status === 'deferred' ? `Restore "${task.title}"` : `Reopen "${task.title}"`}
                      title={task.status === 'deferred' ? 'Restore' : 'Reopen'}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startEditing(task)}
                    aria-label={`Edit "${task.title}"`}
                    title="Edit"
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {confirmDeleteId === task.id ? (
                    <div className="flex items-center gap-1 pl-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTask(task.id);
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
                      onClick={() => setConfirmDeleteId(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      title="Delete"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
