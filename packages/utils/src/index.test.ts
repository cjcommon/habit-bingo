import { describe, expect, it } from "vitest";
import {
  addDays,
  calcStreak,
  completedLines,
  getBingoLines,
  isAllLinesComplete,
  newlyCompletedLines,
  toDateKey,
} from "./index";

describe("bingo utilities", () => {
  it("creates all rows, columns, and diagonals", () => {
    expect(getBingoLines(3)).toHaveLength(8);
    expect(getBingoLines(5)).toHaveLength(12);
  });

  it("detects new and complete lines", () => {
    const before = { 0: "2026-08-31", 1: "2026-08-31" };
    const after = { ...before, 2: "2026-08-31" };

    expect(newlyCompletedLines(before, after, 3)).toEqual([[0, 1, 2]]);
    expect(completedLines(after, 3)).toEqual([[0, 1, 2]]);
  });

  it("detects a perfect board", () => {
    const stamps = Object.fromEntries(
      Array.from({ length: 9 }, (_, index) => [index, "2026-08-31"]),
    );
    expect(isAllLinesComplete(stamps, 3)).toBe(true);
  });

  it("counts a rest day without breaking a streak", () => {
    const today = toDateKey();
    const yesterday = addDays(today, -1);
    const twoDaysAgo = addDays(today, -2);
    expect(calcStreak({ [today]: [0], [twoDaysAgo]: [0] }, [yesterday])).toBe(2);
  });
});
