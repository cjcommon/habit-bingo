import type { HabitPeriod } from "@habit-bingo/types";
import { PERIOD_LABEL } from "@habit-bingo/types";

export const PERIOD_ORDER: readonly HabitPeriod[] = ["daily", "weekly", "monthly"];

export const PERIOD_SHORT_LABEL: Record<HabitPeriod, string> = {
  daily: "日",
  weekly: "週",
  monthly: "月",
};

export const PERIOD_COLOR: Record<HabitPeriod, string> = {
  daily: "#6aaa8a",
  weekly: "#7090e0",
  monthly: "#c4964a",
};

export const PERIOD_GOAL_COLOR: Record<HabitPeriod, string> = {
  daily: "#3c7259",
  weekly: "#4f70b5",
  monthly: "#a67a32",
};

export { PERIOD_LABEL };
