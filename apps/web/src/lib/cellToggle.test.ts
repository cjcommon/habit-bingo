import { describe, expect, it } from "vitest";
import { nextStampPress, patchDailyLog, patchPeriodLog } from "./cellToggle";

describe("cell toggle operations", () => {
  it("advances a repeated habit until its goal, then clears it", () => {
    const cell = { label: "読書", note: "", goal: 2, times: 0, category: null, frozen: false };

    expect(nextStampPress(cell, false)).toEqual({ nextOn: true, nextTimes: 1 });
    expect(nextStampPress({ ...cell, times: 1 }, true)).toEqual({
      nextOn: true,
      nextTimes: 2,
    });
    expect(nextStampPress({ ...cell, times: 2 }, true)).toEqual({
      nextOn: false,
      nextTimes: 0,
    });
  });

  it("adds and removes a period log entry", () => {
    const initial = {
      "2026-08-31": [{ period: "daily" as const, index: 0, label: "読書" }],
    };
    const withWeekly = patchPeriodLog(
      initial,
      "2026-08-31",
      { period: "weekly", index: 0, label: "週次レビュー" },
      true,
    );
    expect(withWeekly["2026-08-31"]).toHaveLength(2);

    const removed = patchPeriodLog(
      withWeekly,
      "2026-08-31",
      { period: "weekly", index: 0, label: "" },
      false,
    );
    expect(removed["2026-08-31"]).toEqual(initial["2026-08-31"]);
  });

  it("keeps the center free cell in a daily log when enabled", () => {
    expect(patchDailyLog({}, "2026-08-31", 0, true, true, 3)["2026-08-31"]).toEqual([0, 4]);
  });
});
