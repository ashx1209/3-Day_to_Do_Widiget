import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { DOT_COLORS, DotColor, TaskItem, getDotColorClass } from '../types/task';
import {
  addDaysToDateString,
  diffCalendarDays,
  formatFullDate,
  formatShortDate,
  getWidgetEntryDate,
} from '../utils/dateLogic';

interface OrganizerWindowProps {
  isOpen: boolean;
  initialTab?: 'horizon' | 'someday';
  todayTasks: TaskItem[];
  tomorrowTasks: TaskItem[];
  dayAfterTasks: TaskItem[];
  somedayVisibleTasks: TaskItem[];
  somedayFutureTasks: TaskItem[];
  referenceDate: string;
  liveTodayDate: string;
  onChangePreviewDate: (dateStr: string) => void;
  onQuickCreateTask: (title: string, dueDate: string | null, color?: DotColor) => void;
  onToggleComplete: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
  onClose: () => void;
}

interface DayQuickSectionProps {
  label: string;
  dateStr: string;
  tasks: TaskItem[];
  referenceDate: string;
  placeholder: string;
  onQuickCreate: (title: string, dueDate: string) => void;
  onToggleComplete: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (id: string) => void;
}

const DayQuickSection: React.FC<DayQuickSectionProps> = ({
  label,
  dateStr,
  tasks,
  referenceDate,
  placeholder,
  onQuickCreate,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
}) => {
  const [draft, setDraft] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onQuickCreate(trimmed, dateStr);
    setDraft('');
  };

  return (
    <div className="pb-5 border-b border-white/10 last:border-b-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-2 mb-2.5">
        <div className="flex items-baseline gap-2.5">
          <h3 className="font-display text-sm font-bold tracking-[0.04em] text-white uppercase">
            {label}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {formatShortDate(dateStr)}
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {tasks.filter((t) => !t.completed).length} active
        </span>
      </div>

      <form onSubmit={handleAdd} className="flex items-center gap-2 mb-2.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-white transition-colors whitespace-nowrap flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      {tasks.length === 0 ? (
        <p className="text-xs text-slate-500 py-1.5 pl-1">No tasks scheduled for this day.</p>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {tasks.map((task) => {
            const isOverdue =
              task.dueDate !== null && diffCalendarDays(task.dueDate, referenceDate) < 0;

            return (
              <li
                key={task.id}
                className="flex items-center justify-between gap-3 py-2 group"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleComplete(task.id)}
                    className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                        : 'border-white/25 hover:border-amber-400/70 text-transparent'
                    }`}
                    aria-label={task.completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" completed`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${getDotColorClass(task.color)}`}
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span
                      className={`text-sm block truncate ${
                        task.completed
                          ? 'line-through text-slate-500'
                          : 'text-slate-100 hover:text-white'
                      }`}
                    >
                      {task.title}
                    </span>
                    {isOverdue && task.dueDate && (
                      <span className="text-[11px] font-mono tabular-nums text-amber-300/80">
                        Due {formatShortDate(task.dueDate)}
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                    aria-label={`Edit ${task.title}`}
                    title="Edit task"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                    aria-label={`Delete ${task.title}`}
                    title="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const OrganizerWindow: React.FC<OrganizerWindowProps> = ({
  isOpen,
  initialTab = 'horizon',
  todayTasks,
  tomorrowTasks,
  dayAfterTasks,
  somedayVisibleTasks,
  somedayFutureTasks,
  referenceDate,
  liveTodayDate,
  onChangePreviewDate,
  onQuickCreateTask,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  onClearCompleted,
  onClose,
}) => {
  const [mobileTab, setMobileTab] = useState<'horizon' | 'someday'>(initialTab);
  const [somedayTitle, setSomedayTitle] = useState('');
  const [somedayDate, setSomedayDate] = useState('');
  const [somedayColor, setSomedayColor] = useState<DotColor>('lime');

  React.useEffect(() => {
    if (isOpen) {
      setMobileTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const todayStr = referenceDate;
  const tomorrowStr = addDaysToDateString(referenceDate, 1);
  const dayAfterStr = addDaysToDateString(referenceDate, 2);

  const isPreviewingFuture = referenceDate !== liveTodayDate;
  const hasAnyCompleted = [
    ...todayTasks,
    ...tomorrowTasks,
    ...dayAfterTasks,
    ...somedayVisibleTasks,
    ...somedayFutureTasks,
  ].some((t) => t.completed);

  const handleCreateSomeday = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = somedayTitle.trim();
    if (!trimmed) return;
    onQuickCreateTask(trimmed, somedayDate ? somedayDate : null, somedayColor);
    setSomedayTitle('');
    setSomedayDate('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Full Task Organizer Window"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-neutral-950/95 border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Organizer Header */}
        <header className="px-5 py-4 sm:px-7 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-white">
              Task Organizer &amp; Someday Vault
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              {isPreviewingFuture ? 'Previewing widget for ' : 'Today is '}
              {formatFullDate(referenceDate)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Simulate Date control to test 3-day prior reveal */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-white/[0.05] border border-white/10">
              <label
                htmlFor="organizer-preview-date"
                className="text-xs text-slate-400 whitespace-nowrap"
              >
                Preview date
              </label>
              <input
                id="organizer-preview-date"
                type="date"
                value={referenceDate}
                onChange={(e) =>
                  onChangePreviewDate(e.target.value || liveTodayDate)
                }
                className="bg-transparent text-xs font-mono tabular-nums text-white focus:outline-none [color-scheme:dark]"
              />
              {isPreviewingFuture && (
                <button
                  type="button"
                  onClick={() => onChangePreviewDate(liveTodayDate)}
                  className="text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1 whitespace-nowrap pl-1 border-l border-white/10"
                  title="Reset to actual today"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {hasAnyCompleted && (
              <button
                type="button"
                onClick={onClearCompleted}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                Clear Completed
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/15 text-slate-300 hover:text-white transition-colors"
              aria-label="Close organizer window"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden px-5 pt-3 pb-2 border-b border-white/10 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileTab('horizon')}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
              mobileTab === 'horizon'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/[0.05] text-slate-300'
            }`}
          >
            3-Day Window ({todayTasks.length + tomorrowTasks.length + dayAfterTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('someday')}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
              mobileTab === 'someday'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/[0.05] text-slate-300'
            }`}
          >
            Someday Vault ({somedayVisibleTasks.length + somedayFutureTasks.length})
          </button>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 min-h-0 overflow-y-auto stuff-scroll grid grid-cols-1 lg:grid-cols-12">
          {/* Left Pane: Active 3-Day Window */}
          <div
            className={`lg:col-span-7 p-5 sm:p-7 space-y-6 lg:border-r lg:border-white/10 ${
              mobileTab === 'horizon' ? 'block' : 'hidden lg:block'
            }`}
          >
            <DayQuickSection
              label="TODAY"
              dateStr={todayStr}
              tasks={todayTasks}
              referenceDate={referenceDate}
              placeholder="Add task for today..."
              onQuickCreate={(title, d) => onQuickCreateTask(title, d, 'orange')}
              onToggleComplete={onToggleComplete}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
            />

            <DayQuickSection
              label="TOMORROW"
              dateStr={tomorrowStr}
              tasks={tomorrowTasks}
              referenceDate={referenceDate}
              placeholder="Add task for tomorrow..."
              onQuickCreate={(title, d) => onQuickCreateTask(title, d, 'sky')}
              onToggleComplete={onToggleComplete}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
            />

            <DayQuickSection
              label="DAY AFTER TOMORROW"
              dateStr={dayAfterStr}
              tasks={dayAfterTasks}
              referenceDate={referenceDate}
              placeholder="Add task for day after tomorrow..."
              onQuickCreate={(title, d) => onQuickCreateTask(title, d, 'amber')}
              onToggleComplete={onToggleComplete}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
            />
          </div>

          {/* Right Pane: Someday & Future-Dated Queue */}
          <div
            className={`lg:col-span-5 p-5 sm:p-7 space-y-6 bg-white/[0.015] ${
              mobileTab === 'someday' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Add Someday Task with Optional Specific Date */}
            <div>
              <h3 className="font-display text-sm font-bold tracking-[0.04em] text-white uppercase mb-1">
                Schedule Someday Task
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Assign a specific date to keep a task hidden from the widget until it reaches the 3-day window.
              </p>

              <form onSubmit={handleCreateSomeday} className="space-y-2.5">
                <input
                  type="text"
                  value={somedayTitle}
                  onChange={(e) => setSomedayTitle(e.target.value)}
                  placeholder="Task title..."
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[165px] relative">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={somedayDate}
                      onChange={(e) => setSomedayDate(e.target.value)}
                      className="w-full min-h-[40px] pl-8 pr-2.5 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-amber-400/70 [color-scheme:dark]"
                      aria-label="Specific date for Someday task"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    {DOT_COLORS.slice(0, 4).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSomedayColor(c.id)}
                        className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                          somedayColor === c.id
                            ? 'border-white bg-white/10'
                            : 'border-white/10'
                        }`}
                        title={c.label}
                        aria-label={`Select ${c.label} dot`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${c.dotClass}`} />
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={!somedayTitle.trim()}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:pointer-events-none text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>

                {somedayDate && diffCalendarDays(somedayDate, referenceDate) >= 3 && (
                  <p className="text-[11px] font-mono tabular-nums text-amber-300/90">
                    Hidden until {formatShortDate(getWidgetEntryDate(somedayDate))} (2 days before {formatShortDate(somedayDate)})
                  </p>
                )}
              </form>
            </div>

            {/* Future-Dated Someday Tasks (Hidden until 3-day window) */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <h3 className="font-display text-xs font-bold tracking-[0.05em] text-slate-300 uppercase">
                  Waiting for 3-Day Window
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {somedayFutureTasks.length}
                </span>
              </div>

              {somedayFutureTasks.length === 0 ? (
                <p className="text-xs text-slate-500 py-1">
                  No future-dated tasks waiting outside the 3-day window.
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {somedayFutureTasks.map((task) => {
                    const due = task.dueDate!;
                    const diff = diffCalendarDays(due, referenceDate);
                    const daysUntilAppear = diff - 2;
                    const entryDate = getWidgetEntryDate(due);

                    return (
                      <li
                        key={task.id}
                        className="py-2.5 flex items-start justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span
                            className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${getDotColorClass(
                              task.color
                            )}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              className={`text-sm text-left block truncate max-w-full ${
                                task.completed
                                  ? 'line-through text-slate-500'
                                  : 'text-slate-100 hover:text-white'
                              }`}
                            >
                              {task.title}
                            </button>
                            <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                              Due {formatShortDate(due)} · Enters {formatShortDate(entryDate)} ({daysUntilAppear}d)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                            aria-label={`Edit ${task.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                            aria-label={`Delete ${task.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Undated Someday Backlog */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <h3 className="font-display text-xs font-bold tracking-[0.05em] text-slate-300 uppercase">
                  Undated Someday (On Widget)
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {somedayVisibleTasks.length}
                </span>
              </div>

              {somedayVisibleTasks.length === 0 ? (
                <p className="text-xs text-slate-500 py-1">No undated someday tasks.</p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {somedayVisibleTasks.map((task) => (
                    <li
                      key={task.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(task.id)}
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            task.completed
                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                              : 'border-white/25 hover:border-amber-400/70 text-transparent'
                          }`}
                          aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${getDotColorClass(
                            task.color
                          )}`}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-sm text-left truncate flex-1 ${
                            task.completed
                              ? 'line-through text-slate-500'
                              : 'text-slate-100 hover:text-white'
                          }`}
                        >
                          {task.title}
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="px-2 py-1 rounded-lg text-[11px] font-medium text-amber-300/90 hover:text-amber-200 hover:bg-amber-400/10 transition-colors whitespace-nowrap"
                        >
                          Set Date
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                          aria-label={`Delete ${task.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
