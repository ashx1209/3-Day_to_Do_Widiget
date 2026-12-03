import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { OrganizerWindow } from './components/OrganizerWindow';
import { SomedayCompanionCard } from './components/SomedayCompanionCard';
import { StuffWidget } from './components/StuffWidget';
import { TaskActionMenu } from './components/TaskActionMenu';
import { TaskDraft, TaskEditorModal } from './components/TaskEditorModal';
import { DotColor, TaskItem } from './types/task';
import {
  classifyTaskForDate,
  createSeedTasks,
  diffCalendarDays,
  formatWeekdayDay,
  getLocalDateString,
} from './utils/dateLogic';

const STORAGE_KEY = 'stuff-3day-tasks-v1';
const BACKDROP_KEY = 'stuff-3day-backdrop-v1';

interface DeletedSnapshot {
  task: TaskItem;
  index: number;
}

export default function App() {
  const [liveTodayDate, setLiveTodayDate] = useState<string>(() =>
    getLocalDateString()
  );
  const [previewDate, setPreviewDate] = useState<string | null>(null);
  const referenceDate = previewDate ?? liveTodayDate;

  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fall back to starter tasks
    }
    return createSeedTasks(getLocalDateString());
  });

  const [backdropMode, setBackdropMode] = useState<'dusk' | 'slate'>(() => {
    try {
      const saved = localStorage.getItem(BACKDROP_KEY);
      return saved === 'slate' ? 'slate' : 'dusk';
    } catch {
      return 'dusk';
    }
  });

  const [selectedTaskForAction, setSelectedTaskForAction] =
    useState<TaskItem | null>(null);
  const [editorState, setEditorState] = useState<{
    isOpen: boolean;
    task: TaskItem | null;
    defaultDueDate: string | null;
  }>({
    isOpen: false,
    task: null,
    defaultDueDate: null,
  });

  const [organizerState, setOrganizerState] = useState<{
    isOpen: boolean;
    initialTab: 'horizon' | 'someday';
  }>({
    isOpen: false,
    initialTab: 'horizon',
  });

  const [lastDeleted, setLastDeleted] = useState<DeletedSnapshot | null>(null);

  // Sync tasks & backdrop to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota issues
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(BACKDROP_KEY, backdropMode);
    } catch {
      // Ignore
    }
  }, [backdropMode]);

  // Keep live calendar date fresh across midnight
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = getLocalDateString();
      setLiveTodayDate((prev) => (prev === current ? prev : current));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-dismiss undo toast after 5 seconds
  useEffect(() => {
    if (!lastDeleted) return;
    const timer = window.setTimeout(() => setLastDeleted(null), 5000);
    return () => window.clearTimeout(timer);
  }, [lastDeleted]);

  const {
    todayTasks,
    tomorrowTasks,
    dayAfterTasks,
    somedayVisibleTasks,
    somedayFutureTasks,
  } = useMemo(() => {
    const today: TaskItem[] = [];
    const tomorrow: TaskItem[] = [];
    const dayAfter: TaskItem[] = [];
    const somedayVisible: TaskItem[] = [];
    const somedayFuture: TaskItem[] = [];

    for (const task of tasks) {
      const bucket = classifyTaskForDate(task, referenceDate);
      if (bucket === 'today') today.push(task);
      else if (bucket === 'tomorrow') tomorrow.push(task);
      else if (bucket === 'dayAfterTomorrow') dayAfter.push(task);
      else if (bucket === 'somedayVisible') somedayVisible.push(task);
      else somedayFuture.push(task);
    }

    const sortBucket = (list: TaskItem[]) =>
      [...list].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return diffCalendarDays(a.dueDate, b.dueDate);
        }
        return a.createdAt.localeCompare(b.createdAt);
      });

    const sortFuture = [...somedayFuture].sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return diffCalendarDays(a.dueDate, b.dueDate);
      }
      return 0;
    });

    return {
      todayTasks: sortBucket(today),
      tomorrowTasks: sortBucket(tomorrow),
      dayAfterTasks: sortBucket(dayAfter),
      somedayVisibleTasks: sortBucket(somedayVisible),
      somedayFutureTasks: sortFuture,
    };
  }, [tasks, referenceDate]);

  const handleToggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : null,
            }
          : t
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      setLastDeleted({ task: prev[idx], index: idx });
      return prev.filter((t) => t.id !== id);
    });
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    setTasks((prev) => {
      if (prev.some((t) => t.id === lastDeleted.task.id)) return prev;
      const next = [...prev];
      next.splice(Math.min(lastDeleted.index, next.length), 0, lastDeleted.task);
      return next;
    });
    setLastDeleted(null);
  };

  const handleSaveTask = (draft: TaskDraft, existingId?: string) => {
    if (existingId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === existingId
            ? {
                ...t,
                title: draft.title,
                notes: draft.notes || undefined,
                color: draft.color,
                dueDate: draft.dueDate,
                completed: draft.completed,
                completedAt: draft.completed
                  ? t.completedAt ?? new Date().toISOString()
                  : null,
              }
            : t
        )
      );
    } else {
      const newTask: TaskItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: draft.title,
        notes: draft.notes || undefined,
        color: draft.color,
        dueDate: draft.dueDate,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [...prev, newTask]);
    }
  };

  const handleQuickCreateTask = (
    title: string,
    dueDate: string | null,
    color: DotColor = 'orange'
  ) => {
    const newTask: TaskItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      color,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [...prev, newTask]);
  };

  const handleClearCompleted = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  };

  const handleChangePreviewDate = (dateStr: string) => {
    setPreviewDate(dateStr === liveTodayDate ? null : dateStr);
  };

  const isPreviewingFuture = referenceDate !== liveTodayDate;

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-hidden">
      {/* Atmospheric Backdrop Layer */}
      {backdropMode === 'dusk' && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src="/src/assets/images/dusk_cityscape_backdrop_1796060567230.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/45 to-slate-950/85" />
        </div>
      )}

      {/* Minimal 3-Zone Top Bar */}
      <header className="relative z-10 border-b border-white/10 bg-slate-950/55 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Stuff
          </a>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-slate-300">
            <button
              type="button"
              onClick={() => setOrganizerState({ isOpen: true, initialTab: 'horizon' })}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Organizer Window
            </button>
            <button
              type="button"
              onClick={() => setOrganizerState({ isOpen: true, initialTab: 'someday' })}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Someday Vault
            </button>
            <button
              type="button"
              onClick={() =>
                setBackdropMode((prev) => (prev === 'dusk' ? 'slate' : 'dusk'))
              }
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {backdropMode === 'dusk' ? 'Minimal Slate' : 'Dusk Backdrop'}
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                setEditorState({
                  isOpen: true,
                  task: null,
                  defaultDueDate: referenceDate,
                })
              }
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        {/* Subtle Contextual Date Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-display text-lg sm:text-xl font-semibold text-white tracking-tight">
              {formatWeekdayDay(referenceDate)}
            </h1>
            <span className="text-xs text-slate-300/85">
              3-Day Window · Today, Tomorrow &amp; Day After Tomorrow
            </span>
          </div>

          {isPreviewingFuture && (
            <button
              type="button"
              onClick={() => setPreviewDate(null)}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-300/40 text-xs font-medium text-amber-200 hover:bg-amber-400/30 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Previewing Future Date · Reset to Today</span>
            </button>
          )}
        </div>

        {/* Balanced Desktop Two-Column Grid / Mobile Single-Widget Focus */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-6">
            <StuffWidget
              todayTasks={todayTasks}
              tomorrowTasks={tomorrowTasks}
              dayAfterTasks={dayAfterTasks}
              somedayVisibleTasks={somedayVisibleTasks}
              hiddenFutureCount={somedayFutureTasks.length}
              referenceDate={referenceDate}
              onSelectTask={(task) => setSelectedTaskForAction(task)}
              onQuickAddBucket={(dueDate) =>
                setEditorState({
                  isOpen: true,
                  task: null,
                  defaultDueDate: dueDate,
                })
              }
              onOpenOrganizer={(tab = 'horizon') =>
                setOrganizerState({ isOpen: true, initialTab: tab })
              }
            />
          </div>

          <div className="lg:col-span-6">
            <SomedayCompanionCard
              somedayFutureTasks={somedayFutureTasks}
              referenceDate={referenceDate}
              liveTodayDate={liveTodayDate}
              onChangePreviewDate={handleChangePreviewDate}
              onQuickCreateTask={handleQuickCreateTask}
              onEditTask={(task) =>
                setEditorState({
                  isOpen: true,
                  task,
                  defaultDueDate: task.dueDate,
                })
              }
              onOpenOrganizer={(tab = 'someday') =>
                setOrganizerState({ isOpen: true, initialTab: tab })
              }
            />
          </div>
        </div>
      </main>

      {/* Undo Delete Toast */}
      {lastDeleted && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-neutral-900/95 border border-white/15 shadow-xl flex items-center gap-4 text-xs text-slate-200">
          <span className="truncate max-w-[200px] sm:max-w-xs">
            Deleted &ldquo;{lastDeleted.task.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap"
          >
            Undo
          </button>
        </div>
      )}

      {/* Task Action Menu (Edit, Delete, Completed on clicking a task) */}
      {selectedTaskForAction && (
        <TaskActionMenu
          task={selectedTaskForAction}
          referenceDate={referenceDate}
          onToggleComplete={handleToggleComplete}
          onEdit={(task) =>
            setEditorState({
              isOpen: true,
              task,
              defaultDueDate: task.dueDate,
            })
          }
          onDelete={handleDeleteTask}
          onClose={() => setSelectedTaskForAction(null)}
        />
      )}

      {/* Add / Edit Task Modal (with Someday Date Picker) */}
      <TaskEditorModal
        isOpen={editorState.isOpen}
        initialTask={editorState.task}
        defaultDueDate={editorState.defaultDueDate}
        referenceDate={referenceDate}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onClose={() =>
          setEditorState({ isOpen: false, task: null, defaultDueDate: null })
        }
      />

      {/* Bigger Organizer Window (opened by clicking the widget's right-edge side panel) */}
      <OrganizerWindow
        isOpen={organizerState.isOpen}
        initialTab={organizerState.initialTab}
        todayTasks={todayTasks}
        tomorrowTasks={tomorrowTasks}
        dayAfterTasks={dayAfterTasks}
        somedayVisibleTasks={somedayVisibleTasks}
        somedayFutureTasks={somedayFutureTasks}
        referenceDate={referenceDate}
        liveTodayDate={liveTodayDate}
        onChangePreviewDate={handleChangePreviewDate}
        onQuickCreateTask={handleQuickCreateTask}
        onToggleComplete={handleToggleComplete}
        onEditTask={(task) =>
          setEditorState({
            isOpen: true,
            task,
            defaultDueDate: task.dueDate,
          })
        }
        onDeleteTask={handleDeleteTask}
        onClearCompleted={handleClearCompleted}
        onClose={() =>
          setOrganizerState((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
}
