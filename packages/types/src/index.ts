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

export type Screen =
  | "home"
  | "edit"
  | "settings"
  | "history"
  | "stats"
  | "weekly";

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

export type DifficultyId = "easy" | "normal" | "hard" | "custom";

export const DIFFICULTY_IDS: DifficultyId[] = ["easy", "normal", "hard", "custom"];

export const DIFFICULTY_LABEL: Record<DifficultyId, string> = {
  easy: "やさしい",
  normal: "ふつう",
  hard: "むずかしい",
  custom: "カスタム",
};

/** 難易度プリセット（custom 以外）— 差が分かるよう段階を明確化 */
export const DIFFICULTY_PRESETS: Record<
  Exclude<DifficultyId, "custom">,
  { freeSpace: boolean; targetLines: number }
> = {
  /** フリーマスあり・目標1ライン（達成しやすい） */
  easy: { freeSpace: true, targetLines: 1 },
  /** フリーマスなし・目標2ライン */
  normal: { freeSpace: false, targetLines: 2 },
  /** フリーマスなし・目標4ライン（本格） */
  hard: { freeSpace: false, targetLines: 4 },
};

export const DIFFICULTY_HINT: Record<Exclude<DifficultyId, "custom">, string> = {
  easy: "フリーあり / 目標1ライン",
  normal: "フリーなし / 目標2ライン",
  hard: "フリーなし / 目標4ライン",
};

export type AchievementId =
  | "first_stamp"
  | "first_bingo"
  | "streak_3"
  | "streak_7"
  | "streak_14"
  | "streak_30"
  | "lines_5"
  | "lines_20"
  | "perfect_day"
  | "category_health"
  | "category_study"
  | "category_chores"
  | "category_work"
  | "category_mind";

export const ACHIEVEMENT_IDS: AchievementId[] = [
  "first_stamp",
  "first_bingo",
  "streak_3",
  "streak_7",
  "streak_14",
  "streak_30",
  "lines_5",
  "lines_20",
  "perfect_day",
  "category_health",
  "category_study",
  "category_chores",
  "category_work",
  "category_mind",
];

export const ACHIEVEMENT_LABEL: Record<AchievementId, string> = {
  first_stamp: "最初のスタンプ",
  first_bingo: "初ビンゴ",
  streak_3: "3日連続",
  streak_7: "7日連続",
  streak_14: "14日連続",
  streak_30: "30日連続",
  lines_5: "累計5ライン",
  lines_20: "累計20ライン",
  perfect_day: "全日コンプリート",
  category_health: "健康カテゴリ",
  category_study: "勉強カテゴリ",
  category_chores: "家事カテゴリ",
  category_work: "仕事カテゴリ",
  category_mind: "心カテゴリ",
};

export const ACHIEVEMENT_DESC: Record<AchievementId, string> = {
  first_stamp: "はじめてマスを押した",
  first_bingo: "はじめてラインをそろえた",
  streak_3: "3日連続で記録した",
  streak_7: "1週間続けた",
  streak_14: "2週間続けた",
  streak_30: "1ヶ月続けた",
  lines_5: "累計5ライン達成",
  lines_20: "累計20ライン達成",
  perfect_day: "その日のマスをすべて達成／休みにした",
  category_health: "健康のマスを押した",
  category_study: "勉強のマスを押した",
  category_chores: "家事のマスを押した",
  category_work: "仕事のマスを押した",
  category_mind: "心のマスを押した",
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
  /** 難易度プリセット */
  difficulty: DifficultyId;
  /** 初回オンボーディング完了 */
  onboardingDone: boolean;
}
