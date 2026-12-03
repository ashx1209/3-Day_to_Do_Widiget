import React, { useEffect, useState } from 'react';
import { Calendar, Check, Trash2, X } from 'lucide-react';
import { DOT_COLORS, DotColor, TaskItem } from '../types/task';
import {
  addDaysToDateString,
  diffCalendarDays,
  formatShortDate,
  getWidgetEntryDate,
} from '../utils/dateLogic';

export interface TaskDraft {
  title: string;
  notes: string;
  color: DotColor;
  dueDate: string | null;
  completed: boolean;
}

interface TaskEditorModalProps {
  isOpen: boolean;
  initialTask?: TaskItem | null;
  defaultDueDate?: string | null;
  referenceDate: string;
  onSave: (draft: TaskDraft, existingId?: string) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  isOpen,
  initialTask,
  defaultDueDate = null,
  referenceDate,
  onSave,
  onDelete,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState<DotColor>('orange');
  const [dueDate, setDueDate] = useState<string | null>(defaultDueDate);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setNotes(initialTask.notes ?? '');
      setColor(initialTask.color);
      setDueDate(initialTask.dueDate);
      setCompleted(initialTask.completed);
    } else {
      setTitle('');
      setNotes('');
      setColor(defaultDueDate === null ? 'lime' : 'orange');
      setDueDate(defaultDueDate);
      setCompleted(false);
    }
  }, [isOpen, initialTask, defaultDueDate]);

  if (!isOpen) return null;

  const todayStr = referenceDate;
  const tomorrowStr = addDaysToDateString(referenceDate, 1);
  const dayAfterStr = addDaysToDateString(referenceDate, 2);

  const selectedQuickSlot =
    dueDate === null
      ? 'someday'
      : dueDate === todayStr
      ? 'today'
      : dueDate === tomorrowStr
      ? 'tomorrow'
      : dueDate === dayAfterStr
      ? 'dayAfter'
      : 'custom';

  const visibilityExplanation = (() => {
    if (!dueDate) {
      return 'No date set — stays visible in the Someday section on your widget.';
    }
    const diff = diffCalendarDays(dueDate, referenceDate);
    if (diff < 0) {
      return `Past due (${formatShortDate(dueDate)}) — shown under TODAY until completed.`;
    }
    if (diff === 0) {
      return `Due today (${formatShortDate(dueDate)}) — shown under TODAY on your widget.`;
    }
    if (diff === 1) {
      return `Due tomorrow (${formatShortDate(dueDate)}) — shown under TOMORROW on your widget.`;
    }
    if (diff === 2) {
      return `Due in 2 days (${formatShortDate(dueDate)}) — shown under DAY AFTER TOMORROW.`;
    }
    const entryDate = getWidgetEntryDate(dueDate);
    const daysUntilEntry = diff - 2;
    return `Hidden from the 3-day widget for ${daysUntilEntry} more day${
      daysUntilEntry === 1 ? '' : 's'
    } — enters DAY AFTER TOMORROW on ${formatShortDate(entryDate)}.`;
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave(
      {
        title: trimmed,
        notes: notes.trim(),
        color,
        dueDate,
        completed,
      },
      initialTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={initialTask ? 'Edit task' : 'New task'}
    >
      <div
        className="w-full sm:max-w-lg bg-neutral-900/95 border border-white/15 rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="task-title-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Task
            </label>
            <input
              id="task-title-input"
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to get done?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">
              Quick Schedule
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-white/[0.05] border border-white/10">
              <button
                type="button"
                onClick={() => setDueDate(todayStr)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedQuickSlot === 'today'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDueDate(tomorrowStr)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedQuickSlot === 'tomorrow'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setDueDate(dayAfterStr)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedQuickSlot === 'dayAfter'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                Day After
              </button>
              <button
                type="button"
                onClick={() => setDueDate(null)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedQuickSlot === 'someday'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                Someday
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="task-date-input" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Specific Date (Someday / Future Scheduling)</span>
              </label>
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate(null)}
                  className="text-xs text-slate-400 hover:text-white transition-colors"
                >
                  Clear date
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                id="task-date-input"
                type="date"
                value={dueDate ?? ''}
                onChange={(e) => setDueDate(e.target.value || null)}
                className="flex-1 min-w-[180px] min-h-[42px] px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/12 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-amber-400/70 [color-scheme:dark]"
              />
              <button
                type="button"
                onClick={() => setDueDate(addDaysToDateString(referenceDate, 7))}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                +1 Week
              </button>
              <button
                type="button"
                onClick={() => setDueDate(addDaysToDateString(referenceDate, 30))}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                +1 Month
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              {visibilityExplanation}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Dot Color
              </span>
              <div className="flex items-center gap-2">
                {DOT_COLORS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setColor(item.id)}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-transform ${
                      color === item.id
                        ? 'border-white bg-white/10 scale-105'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                    aria-label={`Color ${item.label}`}
                    title={item.label}
                  >
                    <span className={`w-3 h-3 rounded-full ${item.dotClass}`} />
                  </button>
                ))}
              </div>
            </div>

            {initialTask && (
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Status
                </span>
                <button
                  type="button"
                  onClick={() => setCompleted((prev) => !prev)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                    completed
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/[0.05] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{completed ? 'Completed' : 'Active'}</span>
                </button>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="task-notes-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="task-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add details or context..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 resize-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
            {initialTask && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialTask.id);
                  onClose();
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors"
              >
                {initialTask ? 'Save Changes' : 'Add Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
