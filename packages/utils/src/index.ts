import type { BoardSize, HabitPeriod, Stamp } from "@habit-bingo/types";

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

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: string, n: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + n);
  return toDateKey(date);
}

export function weekStartKey(date = new Date()): string {
  const copy = new Date(date);
  copy.setDate(copy.getDate() - copy.getDay());
  return toDateKey(copy);
}

export function monthStartKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function periodKey(period: HabitPeriod, date = new Date()): string {
  if (period === "daily") return toDateKey(date);
  if (period === "weekly") return weekStartKey(date);
  return monthStartKey(date);
}

export function lastDayOfMonthKey(date = new Date()): string {
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return toDateKey(last);
}

/** 今日を含む連続日数。今日未記録なら昨日までの連続を返す */
export function calcStreak(dailyLog: Record<string, number[]>): number {
  const today = toDateKey();
  const hasToday = (dailyLog[today]?.length ?? 0) > 0;
  let cursor = hasToday ? today : addDays(today, -1);
  if ((dailyLog[cursor]?.length ?? 0) === 0) return 0;

  let streak = 0;
  while ((dailyLog[cursor]?.length ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function todaySummaryLine(done: number, total = 9): string {
  const left = Math.max(0, total - done);
  if (done === 0) return "今日はまだ 0 / 9";
  if (left === 0) return "今日はコンプリート";
  return `今日は残り${left}つ`;
}
