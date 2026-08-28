import type { BoardSize, HabitPeriod, Stamp, WeekStart } from "@habit-bingo/types";
import { BOARD_SIZE, CELL_COUNT } from "@habit-bingo/types";

export function toMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function toDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function hasStamp(
  stamps: Stamp[],
  habitId: string,
  date: string,
): boolean {
  return stamps.some((s) => s.habitId === habitId && s.date === date);
}

/** 行・列・斜めのインデックス列を返す */
export function getBingoLines(size: BoardSize): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < size; r++) {
    lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  }
  for (let c = 0; c < size; c++) {
    lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  }
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(
    Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)),
  );
  return lines;
}

export function findCompletedLines(
  size: BoardSize,
  stampedCellIndexes: Set<number>,
): number[][] {
  return getBingoLines(size).filter((line) =>
    line.every((idx) => stampedCellIndexes.has(idx)),
  );
}

export function findReachLines(
  size: BoardSize,
  stampedCellIndexes: Set<number>,
): number[][] {
  return getBingoLines(size).filter((line) => {
    const hit = line.filter((idx) => stampedCellIndexes.has(idx)).length;
    return hit === line.length - 1;
  });
}

export function stampedIndexSet(stamps: Record<number, string>): Set<number> {
  return new Set(Object.keys(stamps).map(Number));
}

export function completedLines(
  stamps: Record<number, string>,
  size: BoardSize = BOARD_SIZE,
): number[][] {
  return findCompletedLines(size, stampedIndexSet(stamps));
}

export function bingoLineKey(line: number[]): string {
  return line.join(",");
}

/** 前後のスタンプ状態を比較し、今回新たに完成したラインを返す */
export function newlyCompletedLines(
  prevStamps: Record<number, string>,
  nextStamps: Record<number, string>,
  size: BoardSize = BOARD_SIZE,
): number[][] {
  const prevKeys = new Set(completedLines(prevStamps, size).map(bingoLineKey));
  return completedLines(nextStamps, size).filter((line) => !prevKeys.has(bingoLineKey(line)));
}

/** 盤サイズごとのビンゴライン総数（行+列+斜め2本） */
export function maxBingoLines(size: BoardSize): number {
  return getBingoLines(size).length;
}

export function isAllLinesComplete(
  stamps: Record<number, string>,
  size: BoardSize = BOARD_SIZE,
): boolean {
  return completedLines(stamps, size).length >= maxBingoLines(size);
}

export function reachLines(
  stamps: Record<number, string>,
  size: BoardSize = BOARD_SIZE,
): number[][] {
  return findReachLines(size, stampedIndexSet(stamps));
}

export function remainingCells(
  stamps: Record<number, string>,
  total = CELL_COUNT,
): number {
  return Math.max(0, total - Object.keys(stamps).length);
}

export function currentPeriodKeys(
  date = new Date(),
  weekStart: WeekStart = 0,
): Record<HabitPeriod, string> {
  return {
    daily: periodKey("daily", date, weekStart),
    weekly: periodKey("weekly", date, weekStart),
    monthly: periodKey("monthly", date, weekStart),
  };
}

export function emptyPeriodKeys(): Record<HabitPeriod, string> {
  return { daily: "", weekly: "", monthly: "" };
}

export function fmtStampDate(iso: string): string {
  const [, m, dm] = iso.split("-");
  return `${+(m ?? 0)}/${+(dm ?? 0)}`;
}

export function fmtMonthJp(year: number, month: number): string {
  return `${year}年${month + 1}月`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: string, n: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + n);
  return toDateKey(date);
}

/** weekStart: 0=日曜, 1=月曜 */
export function weekStartKey(date = new Date(), weekStart: WeekStart = 0): string {
  const copy = new Date(date);
  const day = copy.getDay();
  const offset = weekStart === 1 ? (day + 6) % 7 : day;
  copy.setDate(copy.getDate() - offset);
  return toDateKey(copy);
}

export function monthStartKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function periodKey(
  period: HabitPeriod,
  date = new Date(),
  weekStart: WeekStart = 0,
): string {
  if (period === "daily") return toDateKey(date);
  if (period === "weekly") return weekStartKey(date, weekStart);
  return monthStartKey(date);
}

export function lastDayOfMonthKey(date = new Date()): string {
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return toDateKey(last);
}

function dayHasActivity(dailyLog: Record<string, number[]>, day: string): boolean {
  return (dailyLog[day]?.length ?? 0) > 0;
}

/** 今日を含む連続日数。お休み日は橋渡しのみ（日数には含めない）。今日未記録なら昨日から */
export function calcStreak(
  dailyLog: Record<string, number[]>,
  restDays: string[] = [],
): number {
  const today = toDateKey();
  let cursor = today;
  if (!dayHasActivity(dailyLog, today) && !restDays.includes(today)) {
    cursor = addDays(today, -1);
  }

  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (restDays.includes(cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (dayHasActivity(dailyLog, cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    break;
  }
  return streak;
}

export type DayStat = { date: string; count: number; rate: number };

export function lastNDayStats(
  dailyLog: Record<string, number[]>,
  n = 14,
  total = CELL_COUNT,
  restDays: string[] = [],
): DayStat[] {
  const today = toDateKey();
  const out: DayStat[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const count = dailyLog[date]?.length ?? 0;
    const rest = restDays.includes(date);
    out.push({
      date,
      count: rest ? -1 : count,
      rate: rest ? 0 : Math.min(1, count / total),
    });
  }
  return out;
}

export function todaySummaryLine(done: number, total = CELL_COUNT): string {
  const left = Math.max(0, total - done);
  if (done === 0) return `今日はまだ 0 / ${total}`;
  if (left === 0) return "今日はコンプリート";
  return `今日は残り${left}つ`;
}

