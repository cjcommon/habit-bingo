import { describe, expect, it } from "vitest";
import { countCalendarPeriods, mergeCalendarStamps } from "./calendarProjection";
import type { HabitCell } from "./storage";

describe("calendar projections", () => {
  it("merges daily history without duplicating a period entry", () => {
    const habits: HabitCell[] = [
      { label: "読書", note: "", goal: 1, times: 0, category: null, frozen: false },
      { label: "散歩", note: "", goal: 1, times: 0, category: null, frozen: false },
    ];
    const stamps = mergeCalendarStamps(
      [0, 1],
      [{ period: "daily", index: 0, label: "既存の記録" }],
      habits,
    );

    expect(stamps).toEqual([
      { period: "daily", index: 0, label: "既存の記録" },
      { period: "daily", index: 1, label: "散歩" },
    ]);
  });

  it("counts achievements by period", () => {
    expect(
      countCalendarPeriods([
        { period: "daily", index: 0, label: "読書" },
        { period: "weekly", index: 0, label: "週次レビュー" },
        { period: "monthly", index: 0, label: "家計" },
        { period: "daily", index: 1, label: "散歩" },
      ]),
    ).toEqual({ daily: 2, weekly: 1, monthly: 1 });
  });
});
