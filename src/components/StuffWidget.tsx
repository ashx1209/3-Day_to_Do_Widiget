import React from 'react';
import { PanelRightOpen, Plus } from 'lucide-react';
import { TaskItem, getDotColorClass } from '../types/task';
import {
  addDaysToDateString,
  diffCalendarDays,
  formatShortDate,
} from '../utils/dateLogic';

interface StuffWidgetProps {
  todayTasks: TaskItem[];
  tomorrowTasks: TaskItem[];
  dayAfterTasks: TaskItem[];
  somedayVisibleTasks: TaskItem[];
  hiddenFutureCount: number;
  referenceDate: string;
  onSelectTask: (task: TaskItem) => void;
  onQuickAddBucket: (dueDate: string | null) => void;
  onOpenOrganizer: (initialTab?: 'horizon' | 'someday') => void;
}

interface SectionBlockProps {
  title: string;
  dateLabel?: string;
  tasks: TaskItem[];
  referenceDate: string;
  emptyText: string;
  onSelectTask: (task: TaskItem) => void;
  onAdd: () => void;
  showOverdueHint?: boolean;
}

const SectionBlock: React.FC<SectionBlockProps> = ({
  title,
  dateLabel,
  tasks,
  referenceDate,
  emptyText,
  onSelectTask,
  onAdd,
  showOverdueHint = false,
}) => {
  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between gap-2 mb-1.5 group">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-[15px] sm:text-base font-bold tracking-[0.04em] text-white uppercase">
            {title}
          </h2>
          {dateLabel && (
            <span className="text-xs font-mono tabular-nums text-neutral-400">
              {dateLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-[32px] min-w-[32px] -mr-1.5 flex items-center justify-center rounded-lg text-neutral-400 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:text-white hover:bg-white/10 transition-all"
          aria-label={`Add task to ${title}`}
          title={`Add to ${title}`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {tasks.length === 0 ? (
        <p className="text-[13px] text-neutral-500 pl-3.5 py-1">{emptyText}</p>
      ) : (
        <ul className="space-y-0.5">
          {tasks.map((task) => {
            const isOverdue =
              showOverdueHint &&
              task.dueDate !== null &&
              diffCalendarDays(task.dueDate, referenceDate) < 0;

            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="w-full min-h-[42px] flex items-start gap-3 px-1.5 py-2 -mx-1.5 rounded-xl text-left hover:bg-white/[0.07] active:bg-white/[0.11] transition-colors group/row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                >
                  <span
                    className={`mt-[7px] w-1.5 h-1.5 rounded-full shrink-0 transition-opacity ${getDotColorClass(
                      task.color
                    )} ${task.completed ? 'opacity-45' : 'opacity-95'}`}
                    aria-hidden="true"
                  />
                  <span className="flex-1 min-w-0 text-[15px] leading-snug">
                    <span
                      className={
                        task.completed
                          ? 'line-through text-neutral-400/75'
                          : 'text-neutral-100 group-hover/row:text-white'
                      }
                    >
                      {task.title}
                    </span>
                    {isOverdue && task.dueDate && (
                      <span className="ml-2 text-xs font-mono tabular-nums text-amber-300/80">
                        · {formatShortDate(task.dueDate)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export const StuffWidget: React.FC<StuffWidgetProps> = ({
  todayTasks,
  tomorrowTasks,
  dayAfterTasks,
  somedayVisibleTasks,
  hiddenFutureCount,
  referenceDate,
  onSelectTask,
  onQuickAddBucket,
  onOpenOrganizer,
}) => {
  const todayStr = referenceDate;
  const tomorrowStr = addDaysToDateString(referenceDate, 1);
  const dayAfterStr = addDaysToDateString(referenceDate, 2);

  return (
    <div className="relative w-full bg-neutral-950/76 backdrop-blur-xl border border-white/12 rounded-2xl shadow-2xl overflow-hidden flex items-stretch">
      {/* Main Widget Content */}
      <div className="flex-1 min-w-0 px-5 py-5 sm:px-7 sm:py-6 space-y-5">
        <SectionBlock
          title="TODAY"
          dateLabel={formatShortDate(todayStr)}
          tasks={todayTasks}
          referenceDate={referenceDate}
          emptyText="Nothing due today"
          onSelectTask={onSelectTask}
          onAdd={() => onQuickAddBucket(todayStr)}
          showOverdueHint
        />

        <SectionBlock
          title="TOMORROW"
          dateLabel={formatShortDate(tomorrowStr)}
          tasks={tomorrowTasks}
          referenceDate={referenceDate}
          emptyText="Clear for tomorrow"
          onSelectTask={onSelectTask}
          onAdd={() => onQuickAddBucket(tomorrowStr)}
        />

        <SectionBlock
          title="DAY AFTER TOMORROW"
          dateLabel={formatShortDate(dayAfterStr)}
          tasks={dayAfterTasks}
          referenceDate={referenceDate}
          emptyText="Nothing scheduled yet"
          onSelectTask={onSelectTask}
          onAdd={() => onQuickAddBucket(dayAfterStr)}
        />

        <div className="pt-1 border-t border-white/[0.08]">
          <SectionBlock
            title="SOMEDAY"
            tasks={somedayVisibleTasks}
            referenceDate={referenceDate}
            emptyText="No undated someday tasks"
            onSelectTask={onSelectTask}
            onAdd={() => onQuickAddBucket(null)}
          />

          {hiddenFutureCount > 0 && (
            <button
              type="button"
              onClick={() => onOpenOrganizer('someday')}
              className="mt-2 w-full min-h-[38px] pl-3.5 pr-2 py-1.5 rounded-lg text-left text-xs text-neutral-400 hover:text-amber-300 hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-2"
            >
              <span className="font-mono tabular-nums">
                +{hiddenFutureCount} dated task{hiddenFutureCount === 1 ? '' : 's'} waiting for 3-day window
              </span>
              <span className="shrink-0 text-neutral-300 underline underline-offset-4">
                View
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Right-Edge Side Panel Trigger */}
      <button
        type="button"
        onClick={() => onOpenOrganizer('horizon')}
        className="w-10 sm:w-11 shrink-0 border-l border-white/[0.08] bg-white/[0.025] hover:bg-white/[0.09] active:bg-white/[0.14] transition-colors flex flex-col items-center justify-center gap-3 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400"
        aria-label="Open bigger task organizer window"
        title="Click right edge to open full task organizer"
      >
        <PanelRightOpen className="w-4 h-4 text-neutral-400 group-hover:text-amber-300 transition-colors" />
        <span className="w-1 h-12 rounded-full bg-white/15 group-hover:bg-amber-300/70 transition-colors" />
        <span className="text-[10px] font-medium tracking-widest uppercase text-neutral-500 group-hover:text-neutral-200 [writing-mode:vertical-rl] rotate-180 select-none">
          Organize
        </span>
      </button>
    </div>
  );
};
