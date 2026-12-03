import React from 'react';
import { Check, Pencil, RotateCcw, Trash2, X } from 'lucide-react';
import { TaskItem, getDotColorClass } from '../types/task';
import { diffCalendarDays, formatShortDate } from '../utils/dateLogic';

interface TaskActionMenuProps {
  task: TaskItem;
  referenceDate: string;
  onToggleComplete: (id: string) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const TaskActionMenu: React.FC<TaskActionMenuProps> = ({
  task,
  referenceDate,
  onToggleComplete,
  onEdit,
  onDelete,
  onClose,
}) => {
  const scheduleLabel = React.useMemo(() => {
    if (!task.dueDate) return 'Someday · No specific date';
    const diff = diffCalendarDays(task.dueDate, referenceDate);
    if (diff < 0) return `Overdue · ${formatShortDate(task.dueDate)}`;
    if (diff === 0) return `Today · ${formatShortDate(task.dueDate)}`;
    if (diff === 1) return `Tomorrow · ${formatShortDate(task.dueDate)}`;
    if (diff === 2) return `Day after tomorrow · ${formatShortDate(task.dueDate)}`;
    return `Scheduled · ${formatShortDate(task.dueDate)}`;
  }, [task.dueDate, referenceDate]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Actions for ${task.title}`}
    >
      <div
        className="w-full sm:max-w-sm bg-neutral-900/95 border border-white/15 rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 text-slate-100 animate-in fade-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${getDotColorClass(task.color)}`}
                aria-hidden="true"
              />
              <h3
                className={`text-base font-medium leading-snug ${
                  task.completed ? 'line-through text-slate-400' : 'text-white'
                }`}
              >
                {task.title}
              </h3>
            </div>
            <p className="mt-1.5 pl-4.5 text-xs text-slate-400 font-mono tabular-nums">
              {scheduleLabel}
            </p>
            {task.notes && (
              <p className="mt-2 pl-4.5 text-xs text-slate-300/80 leading-relaxed line-clamp-2">
                {task.notes}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close task actions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              onToggleComplete(task.id);
              onClose();
            }}
            className="min-h-[44px] w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/30 text-left text-sm font-medium text-white transition-colors"
          >
            {task.completed ? (
              <>
                <RotateCcw className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Mark as Incomplete</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Completed</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="min-h-[44px] w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-left text-sm font-medium text-white transition-colors"
          >
            <Pencil className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Edit Task &amp; Date</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
            className="min-h-[44px] w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/30 text-left text-sm font-medium text-rose-300 transition-colors"
          >
            <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Delete Task</span>
          </button>
        </div>
      </div>
    </div>
  );
};
