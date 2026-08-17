export type Tab = "bingo" | "calendar";

export type Screen =
  | "home"
  | "calendar"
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
}

export interface Board {
  month: string; // YYYY-MM
  size: BoardSize;
  cellIds: string[];
}

/** ビンゴ・カレンダー共通の単一ソース */
export interface Stamp {
  habitId: string;
  date: string; // YYYY-MM-DD
}

export interface BingoRecord {
  month: string;
  at: string; // ISO
  lines: number[][];
}

export interface Settings {
  size: BoardSize;
  resetMode: "monthly" | "manual";
}
