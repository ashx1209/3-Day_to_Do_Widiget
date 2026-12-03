import React, { useState } from 'react';
import { Calendar, Maximize2, RotateCcw } from 'lucide-react';
import { DotColor, TaskItem, getDotColorClass } from '../types/task';
import {
  addDaysToDateString,
  diffCalendarDays,
  formatShortDate,
  getWidgetEntryDate,
} from '../utils/dateLogic';

interface SomedayCompanionCardProps {
  somedayFutureTasks: TaskItem[];
  referenceDate: string;
  liveTodayDate: string;
  onChangePreviewDate: (dateStr: string) => void;
  onQuickCreateTask: (title: string, dueDate: string | null, color?: DotColor) => void;
  onEditTask: (task: TaskItem) => void;
  onOpenOrganizer: (tab?: 'horizon' | 'someday') => void;
}

export const SomedayCompanionCard: React.FC<SomedayCompanionCardProps> = ({
  somedayFutureTasks,
  referenceDate,
  liveTodayDate,
  onChangePreviewDate,
  onQuickCreateTask,
  onEditTask,
  onOpenOrganizer,
}) => {
  const [title, setTitle] = useState('');
  const [dateStr, setDateStr] = useState(() =>
    addDaysToDateString(referenceDate, 5)
  );

  const isPreviewing = referenceDate !== liveTodayDate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onQuickCreateTask(trimmed, dateStr || null, 'lime');
    setTitle('');
  };

  const diffFromRef = dateStr ? diffCalendarDays(dateStr, referenceDate) : null;

  return (
    <aside className="w-full bg-neutral-950/65 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-slate-100 space-y-6">
      {/* Header & Open Bigger Window trigger */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-white">
            Someday Date Vault
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Future-dated Someday tasks stay out of your widget until 2 days before they are due.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenOrganizer('someday')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Full Window</span>
        </button>
      </div>

      {/* Quick Schedule Someday Task */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <label htmlFor="companion-someday-title" className="block text-xs font-medium text-slate-300">
          Schedule a Someday Task
        </label>
        <input
          id="companion-someday-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Renew passport, Car service..."
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[160px] relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full min-h-[40px] pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-amber-400/70 [color-scheme:dark]"
              aria-label="Target date"
            />
          </div>
          <button
            type="button"
            onClick={() => setDateStr('')}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs transition-colors whitespace-nowrap ${
              !dateStr
                ? 'bg-white/15 border-white/30 text-white'
                : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            No Date
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:pointer-events-none text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Schedule
          </button>
        </div>

        <p className="text-[11px] font-mono tabular-nums text-slate-400">
          {!dateStr
            ? 'No date — appears immediately under SOMEDAY on widget.'
            : diffFromRef !== null && diffFromRef >= 3
            ? `Hidden from widget for ${diffFromRef - 2}d · appears on ${formatShortDate(
                getWidgetEntryDate(dateStr)
              )}`
            : 'Within 3-day horizon — appears on the widget right away.'}
        </p>
      </form>

      {/* Queued Future Tasks */}
      <div className="pt-4 border-t border-white/10">
        <div className="flex items-baseline justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Hidden Until 3-Day Window
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {somedayFutureTasks.length} queued
          </span>
        </div>

        {somedayFutureTasks.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            Every dated task is already inside your 3-day window.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.06] max-h-[220px] overflow-y-auto stuff-scroll pr-1">
            {somedayFutureTasks.map((task) => {
              const due = task.dueDate!;
              const diff = diffCalendarDays(due, referenceDate);
              const entryDate = getWidgetEntryDate(due);
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="w-full py-2.5 flex items-start justify-between gap-3 text-left hover:bg-white/[0.04] rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${getDotColorClass(
                          task.color
                        )}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm text-slate-100 truncate">
                        {task.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {formatShortDate(due)} · in {diff - 2}d ({formatShortDate(entryDate)})
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Interactive 3-Day Time Preview Bar */}
      <div className="pt-4 border-t border-white/10">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-slate-300">
            Test 3-Day Reveal
          </span>
          {isPreviewing && (
            <button
              type="button"
              onClick={() => onChangePreviewDate(liveTodayDate)}
              className="text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Back to Today</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Today', offset: 0 },
            { label: '+3 Days', offset: 3 },
            { label: '+5 Days', offset: 5 },
            { label: '+10 Days', offset: 10 },
          ].map((preset) => {
            const target = addDaysToDateString(liveTodayDate, preset.offset);
            const active = referenceDate === target;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangePreviewDate(target)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/[0.05] hover:bg-white/10 text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
