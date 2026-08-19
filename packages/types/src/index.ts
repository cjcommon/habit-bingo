export type HabitPeriod = "daily" | "weekly" | "monthly";

export type Screen =
  | "home"
  | "edit-cells"
  | "settings"
  | "privacy"
  | "terms";

export type BoardSize = 3 | 4;

export type ThemeId = "sage" | "coral" | "ocean" | "lavender" | "autumn";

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

export interface Settings {
  size: BoardSize;
  resetMode: "monthly" | "manual";
  reminders: Record<HabitPeriod, ReminderPref>;
  freeSpace: boolean;
  reachNotify: boolean;
  theme: ThemeId;
}
