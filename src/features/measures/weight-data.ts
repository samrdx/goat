import type { BodyWeight } from '@/domain/body-weight';

/** Calendar days in the Medidas window: today and the 29 days before it. */
export const WINDOW_DAYS = 30;

const MS_PER_DAY = 86_400_000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** `YYYY-MM-DD` in the lifter's local calendar. */
export function localDay(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function dayToDate(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1);
}

/** First day of a window of `days` calendar days that ends on `today`. */
export function windowStartDay(today: string, days: number): string {
  const start = dayToDate(today);
  start.setDate(start.getDate() - (days - 1));
  return localDay(start);
}

/** Whole calendar days from `fromDay` to `toDay`, immune to DST shifts. */
function daysBetween(fromDay: string, toDay: string): number {
  const from = dayToDate(fromDay);
  const to = dayToDate(toDay);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / MS_PER_DAY);
}

/** `82,4`: one decimal, comma separator, like the rest of the Spanish UI. */
export function formatKg(weightKg: number): string {
  return weightKg.toFixed(1).replace('.', ',');
}

/** `Hoy` for today, otherwise `11 dic`. */
export function formatDayLabel(day: string, today: string): string {
  if (day === today) return 'Hoy';
  return dayToDate(day).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

/**
 * Reads what the lifter typed: digits with an optional comma or dot decimal.
 * Rounds to one decimal, the precision the screen shows. Returns `null` for
 * anything that is not a plain number; range rules stay in the domain.
 */
export function parseWeightInput(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(trimmed)) return null;
  const value = Number(trimmed.replace(',', '.'));
  return Math.round(value * 10) / 10;
}

/** Change between the first and last value of `entries` (oldest first), or `null` below two values. */
export function weightDeltaLabel(entries: readonly BodyWeight[], days: number): string | null {
  const first = entries[0];
  const last = entries[entries.length - 1];
  if (!first || !last || entries.length < 2) return null;
  const delta = Math.round((last.weightKg - first.weightKg) * 10) / 10;
  if (delta === 0) return `Sin cambios en ${days} días`;
  const sign = delta < 0 ? '−' : '+';
  return `${sign}${formatKg(Math.abs(delta))} kg en ${days} días`;
}

export interface ChartFrame {
  fromDay: string;
  toDay: string;
  width: number;
  height: number;
  /** Empty margin on every side, so the points and their halo are never clipped. */
  pad: number;
}

export interface ChartPoint {
  day: string;
  weightKg: number;
  x: number;
  y: number;
}

export interface ChartTick {
  label: string;
  y: number;
}

export interface WeightChart {
  points: ChartPoint[];
  /** SVG path through every point; empty with fewer than two points. */
  linePath: string;
  /** Three gridlines, top (heaviest) to bottom. */
  ticks: ChartTick[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function tickLabel(weightKg: number): string {
  return Number.isInteger(weightKg) ? String(weightKg) : formatKg(weightKg);
}

/**
 * Pure geometry for the evolution chart: x follows the calendar day inside the
 * window, y follows the weight between two whole-kilogram bounds. Entries
 * outside the window are ignored.
 */
export function buildWeightChart(entries: readonly BodyWeight[], frame: ChartFrame): WeightChart {
  const { fromDay, toDay, width, height, pad } = frame;
  const span = daysBetween(fromDay, toDay);
  const inWindow = entries.filter((entry) => entry.day >= fromDay && entry.day <= toDay);
  if (inWindow.length === 0) return { points: [], linePath: '', ticks: [] };

  const weights = inWindow.map((entry) => entry.weightKg);
  const low = Math.floor(Math.min(...weights));
  const high = Math.max(Math.ceil(Math.max(...weights)), low + 1);
  const plotWidth = width - 2 * pad;
  const plotHeight = height - 2 * pad;
  const yOf = (weightKg: number) => round1(pad + ((high - weightKg) / (high - low)) * plotHeight);

  const points = inWindow.map((entry) => ({
    day: entry.day,
    weightKg: entry.weightKg,
    x: span === 0 ? width / 2 : round1(pad + (daysBetween(fromDay, entry.day) / span) * plotWidth),
    y: yOf(entry.weightKg),
  }));

  const linePath =
    points.length < 2
      ? ''
      : points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ');

  const middle = (low + high) / 2;
  const ticks = [high, middle, low].map((value) => ({ label: tickLabel(value), y: yOf(value) }));

  return { points, linePath, ticks };
}
