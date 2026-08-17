export type HabitPeriod = "daily" | "weekly" | "monthly";

export type Screen =
  | "home"
  | "edit-cells"
  | "settings"
  | "privacy"
  | "terms";

export type BoardSize = 3 | 4;

export interface Habit {
  id: string;
  label: string;
  color: string;
  order: number;
  period: HabitPeriod;
}

export interface Board {
  month: string; // YYYY-MM
  size: BoardSize;
  period: HabitPeriod;
  cellIds: string[];
}

/** ビンゴ・カレンダー共通の単一ソース */
export interface Stamp {
  habitId: string;
  date: string; // YYYY-MM-DD（週次は週開始日、月次は YYYY-MM-01）
  period: HabitPeriod;
}

export interface BingoRecord {
  month: string;
  period: HabitPeriod;
  at: string; // ISO
  lines: number[][];
}

export interface Settings {
  size: BoardSize;
  resetMode: "monthly" | "manual";
}
