export type DotColor = 'neutral' | 'orange' | 'lime' | 'sky' | 'amber' | 'rose';

export type WidgetBucket =
  | 'today'
  | 'tomorrow'
  | 'dayAfterTomorrow'
  | 'somedayVisible'
  | 'somedayHiddenFuture';

export interface TaskItem {
  id: string;
  title: string;
  notes?: string;
  completed: boolean;
  color: DotColor;
  /**
   * YYYY-MM-DD for dated tasks (including dated Someday tasks).
   * null for undated Someday tasks.
   */
  dueDate: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface DotColorMeta {
  id: DotColor;
  label: string;
  dotClass: string;
  swatchHex: string;
}

export const DOT_COLORS: DotColorMeta[] = [
  { id: 'neutral', label: 'Stone', dotClass: 'bg-slate-400', swatchHex: '#94a3b8' },
  { id: 'orange', label: 'Coral', dotClass: 'bg-orange-400', swatchHex: '#fb923c' },
  { id: 'lime', label: 'Lime', dotClass: 'bg-lime-400', swatchHex: '#a3e635' },
  { id: 'sky', label: 'Sky', dotClass: 'bg-sky-400', swatchHex: '#38bdf8' },
  { id: 'amber', label: 'Amber', dotClass: 'bg-amber-400', swatchHex: '#fbbf24' },
  { id: 'rose', label: 'Rose', dotClass: 'bg-rose-400', swatchHex: '#fb7185' },
];

export function getDotColorClass(color: DotColor): string {
  return DOT_COLORS.find((c) => c.id === color)?.dotClass ?? 'bg-slate-400';
}
