export type HabitPeriod = "daily" | "weekly" | "monthly";

export const PERIODS: HabitPeriod[] = ["daily", "weekly", "monthly"];

export const PERIOD_LABEL: Record<HabitPeriod, string> = {
  daily: "デイリー",
  weekly: "ウィークリー",
  monthly: "マンスリー",
};

/** 既定は 3×3（後方互換の定数） */
export const BOARD_SIZE = 3 as BoardSize;
export const CELL_COUNT = 9;
export const FREE_INDEX = 4;

export type BoardSize = 3 | 4 | 5;

export const BOARD_SIZES: BoardSize[] = [3, 4, 5];

export function cellCount(size: BoardSize): number {
  return size * size;
}

/** 奇数辺のみ中央フリーマス。偶数辺は null（フリー無効） */
export function freeIndexFor(size: BoardSize): number | null {
  if (size % 2 === 0) return null;
  return Math.floor((size * size) / 2);
}

export function isBoardSize(value: unknown): value is BoardSize {
  return value === 3 || value === 4 || value === 5;
}

export const MAX_BOARD_HISTORY = 36;
export const MAX_USER_TEMPLATES = 20;
export const APP_MAX_WIDTH = 430;
export const MAX_UNDO = 20;
export const MAX_PROFILES = 5;

export type Screen = "home" | "edit" | "settings" | "history" | "stats";

export type ThemeId = "sage" | "coral" | "ocean" | "lavender" | "autumn";

/** 0 = 日曜始まり, 1 = 月曜始まり */
export type WeekStart = 0 | 1;

export type ReminderSlotId = "morning" | "noon" | "night";

export const REMINDER_SLOTS: ReminderSlotId[] = ["morning", "noon", "night"];

export const REMINDER_SLOT_LABEL: Record<ReminderSlotId, string> = {
  morning: "朝",
  noon: "昼",
  night: "夜",
};

export type HabitCategoryId =
  | "health"
  | "study"
  | "chores"
  | "work"
  | "mind"
  | "other";

export const HABIT_CATEGORIES: HabitCategoryId[] = [
  "health",
  "study",
  "chores",
  "work",
  "mind",
  "other",
];

export const HABIT_CATEGORY_LABEL: Record<HabitCategoryId, string> = {
  health: "健康",
  study: "勉強",
  chores: "家事",
  work: "仕事",
  mind: "心",
  other: "その他",
};

export const HABIT_CATEGORY_COLOR: Record<HabitCategoryId, string> = {
  health: "#e8714a",
  study: "#5a9ea0",
  chores: "#c8a55a",
  work: "#7ab0d0",
  mind: "#9a8acd",
  other: "#7acdb0",
};

export function isHabitCategory(value: unknown): value is HabitCategoryId {
  return (
    value === "health" ||
    value === "study" ||
    value === "chores" ||
    value === "work" ||
    value === "mind" ||
    value === "other"
  );
}

export interface Habit {
  id: string;
  label: string;
  color: string;
  order: number;
  period: HabitPeriod;
}

export interface Board {
  month: string;
  size: BoardSize;
  period: HabitPeriod;
  cellIds: string[];
}

export interface Stamp {
  habitId: string;
  date: string;
  period: HabitPeriod;
}

export interface BingoRecord {
  month: string;
  period: HabitPeriod;
  at: string;
  lines: number[][];
}

export interface ReminderPref {
  enabled: boolean;
  time: string;
}

export interface ReminderSlot {
  enabled: boolean;
  time: string;
}

export interface Settings {
  size: BoardSize;
  resetMode: "monthly" | "manual";
  reminders: Record<HabitPeriod, ReminderPref>;
  freeSpace: boolean;
  reachNotify: boolean;
  theme: ThemeId;
  weekStart: WeekStart;
  feedbackSound: boolean;
  feedbackHaptic: boolean;
  /** 0 = 目標なし, 1〜8 = 目標ライン数 */
  targetLines: number;
  /** お休み日（YYYY-MM-DD）。ストリークを切らない */
  restDays: string[];
  /** デイリーの朝・昼・夜リマインダー */
  dailySlots: Record<ReminderSlotId, ReminderSlot>;
}
