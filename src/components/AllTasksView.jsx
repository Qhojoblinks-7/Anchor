import { useMemo, useState } from 'react';
import { Plus, Check, RotateCcw, Clock, Pencil, Trash2 } from 'lucide-react';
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
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
          All Tasks
        </h1>
        <p className="text-sm text-[#a1a1aa]">
          Keep commitments light, tagged by energy needed, with one concrete starting step.
        </p>
      </div>

      {/* Sleek Inline Composer (no bulky permanent form card) */}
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
            placeholder="Add a task (e.g., Outline Tuesday update)..."
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowAddDetails((prev) => !prev)}
            className="min-h-[36px] rounded-full px-3 py-1.5 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
          >
            {showAddDetails ? 'Fewer' : `${energyNeeded}`}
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
          <div className="grid grid-cols-1 gap-2.5 pt-0.5 sm:grid-cols-12">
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
                placeholder="Smallest step (optional, e.g., Open doc & list 3 bullets)"
                className="w-full rounded-full border border-white/[0.08] bg-[#111114] px-4 py-2 text-xs text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
              />
            </div>
          </div>
        )}
      </form>

      {/* Filter Bars */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex items-center gap-1 self-start rounded-full bg-[#111114] p-1 overflow-x-auto max-w-full no-scrollbar"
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
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white/[0.12] text-[#f4f4f5]'
                    : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono-num ml-1 text-[#71717a]">({counts[tab.id]})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap" role="group" aria-label="Filter tasks by energy">
          {['All', ...ENERGY_LEVELS].map((lvl) => {
            const active = energyFilter === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setEnergyFilter(lvl)}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-400/15 text-teal-200'
                    : 'bg-[#111114] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                }`}
              >
                {lvl === 'All' ? 'All energy' : lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] divide-y divide-white/[0.06]">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[#f4f4f5]">
              Nothing in this view right now
            </p>
            <p className="text-xs text-[#a1a1aa]">
              {statusFilter === 'todo'
                ? 'Add a task above or adjust the energy filter.'
                : statusFilter === 'done'
                  ? 'Completed tasks will appear here as quiet proof of follow-through.'
                  : 'Deferred tasks rest here out of today’s spotlight until you want them back.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isEditing = editingId === task.id;

            if (isEditing) {
              return (
                <div key={task.id} className="p-4 sm:p-5 space-y-3 bg-[#16161b] first:rounded-t-2xl last:rounded-b-2xl">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <input
                      type="text"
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
                      type="button"
                      onClick={() => saveEdit(task.id)}
                      className="min-h-[36px] rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-amber-200 whitespace-nowrap shrink-0"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={task.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#16161b] first:rounded-t-2xl last:rounded-b-2xl sm:flex-row sm:items-center sm:justify-between sm:px-5"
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

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717a]">
                      <span className="text-[#a1a1aa]">{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.energyNeeded} energy</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{task.createdAt}</span>
                    </div>
                    <p
                      className={`text-sm font-medium ${
                        task.status === 'done' ? 'text-[#71717a] line-through' : 'text-[#f4f4f5]'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.smallestStep && (
                      <p className="text-xs text-[#a1a1aa]">
                        Smallest step: {task.smallestStep}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                  {task.status === 'todo' && (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'deferred')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Defer</span>
                    </button>
                  )}
                  {task.status === 'deferred' && (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'todo')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  )}
                  {task.status === 'done' && (
                    <button
                      type="button"
                      onClick={() => onSetTaskStatus(task.id, 'todo')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startEditing(task)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === task.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTask(task.id);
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
                      onClick={() => setConfirmDeleteId(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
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
