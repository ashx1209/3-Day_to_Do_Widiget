import { TaskItem, WidgetBucket } from '../types/task';

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function diffCalendarDays(targetDateStr: string, referenceDateStr: string): number {
  const target = parseLocalDate(targetDateStr).getTime();
  const ref = parseLocalDate(referenceDateStr).getTime();
  return Math.round((target - ref) / 86400000);
}

/**
 * Core 3-day rolling horizon rule:
 * - diff <= 0: TODAY (includes overdue unfinished tasks)
 * - diff === 1: TOMORROW
 * - diff === 2: DAY AFTER TOMORROW
 * - diff >= 3: HIDDEN from the 3-day widget (stays in Scheduled Someday Vault)
 * - dueDate === null: SOMEDAY (visible in widget's Someday section)
 */
export function classifyTaskForDate(task: TaskItem, referenceDateStr: string): WidgetBucket {
  if (!task.dueDate) {
    return 'somedayVisible';
  }
  const diff = diffCalendarDays(task.dueDate, referenceDateStr);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === 2) return 'dayAfterTomorrow';
  return 'somedayHiddenFuture';
}

/**
 * Returns the date when a future-dated task enters the 3-day widget
 * (i.e. when it becomes "Day After Tomorrow", 2 days prior to its due date).
 */
export function getWidgetEntryDate(dueDateStr: string): string {
  return addDaysToDateString(dueDateStr, -2);
}

export function formatShortDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatFullDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatWeekdayDay(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function createSeedTasks(referenceDateStr: string): TaskItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'seed-1',
      title: 'You can edit a task by clicking on it',
      notes: 'Tap any task to mark it completed, edit details, change date, or delete it.',
      completed: true,
      color: 'neutral',
      dueDate: referenceDateStr,
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: 'seed-2',
      title: 'Click on the right edge of the widget to organize your tasks',
      notes: 'Opens the full Organizer Window where you can manage Today, Tomorrow, Day After Tomorrow, and Someday dates.',
      completed: false,
      color: 'orange',
      dueDate: referenceDateStr,
      createdAt: nowIso,
    },
    {
      id: 'seed-3',
      title: 'Pick up groceries for dinner',
      completed: false,
      color: 'sky',
      dueDate: addDaysToDateString(referenceDateStr, 1),
      createdAt: nowIso,
    },
    {
      id: 'seed-4',
      title: 'Confirm dentist appointment',
      completed: false,
      color: 'amber',
      dueDate: addDaysToDateString(referenceDateStr, 2),
      createdAt: nowIso,
    },
    {
      id: 'seed-5',
      title: 'Realme service centre',
      notes: 'Undated Someday task — stays visible in the Someday section until scheduled.',
      completed: false,
      color: 'lime',
      dueDate: null,
      createdAt: nowIso,
    },
    {
      id: 'seed-6',
      title: 'Renew vehicle insurance policy',
      notes: 'Dated Someday task — hidden from the 3-day widget until 2 days prior.',
      completed: false,
      color: 'orange',
      dueDate: addDaysToDateString(referenceDateStr, 5),
      createdAt: nowIso,
    },
    {
      id: 'seed-7',
      title: 'Submit quarterly project expenses',
      notes: 'Dated Someday task — automatically enters Day After Tomorrow two days before due date.',
      completed: false,
      color: 'sky',
      dueDate: addDaysToDateString(referenceDateStr, 12),
      createdAt: nowIso,
    },
  ];
}
