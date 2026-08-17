import type { BoardSize, Stamp } from "@habit-bingo/types";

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
