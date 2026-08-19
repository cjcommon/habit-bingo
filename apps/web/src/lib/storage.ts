import type { HabitPeriod, ReminderPref, Settings, ThemeId } from "@habit-bingo/types";

const KEY = "habitbingo:v1";

export const FREE_INDEX = 4;

export type CellStamps = Record<number, string>;

export type HabitCell = {
  label: string;
  note: string;
  goal: number;
  times: number;
};

export type HabitsByPeriod = Record<HabitPeriod, HabitCell[]>;
export type StampsByPeriod = Record<HabitPeriod, CellStamps>;

export type BoardArchive = {
  id: string;
  period: HabitPeriod;
  key: string;
  stamps: CellStamps;
  habits: HabitCell[];
  savedAt: string;
};

export type UserTemplate = {
  id: string;
  name: string;
  cells: HabitCell[];
};

export type AppPersist = {
  habitsByPeriod: HabitsByPeriod;
  stampsByPeriod: StampsByPeriod;
  periodKeys: Record<HabitPeriod, string>;
  dailyLog: Record<string, number[]>;
  settings: Settings;
  lastReminderSent: Partial<Record<HabitPeriod, string>>;
  boardHistory?: BoardArchive[];
  userTemplates?: UserTemplate[];
  updatedAt?: number;
};

export const DEFAULT_REMINDERS: Record<HabitPeriod, ReminderPref> = {
  daily: { enabled: false, time: "21:00" },
  weekly: { enabled: false, time: "18:00" },
  monthly: { enabled: false, time: "18:00" },
};

export const DEFAULT_SETTINGS: Settings = {
  size: 3,
  resetMode: "monthly",
  reminders: DEFAULT_REMINDERS,
  freeSpace: true,
  reachNotify: true,
  theme: "sage",
};

export const EMPTY_STAMPS: StampsByPeriod = {
  daily: {},
  weekly: {},
  monthly: {},
};

export function makeCell(label: string, note = "", goal = 0): HabitCell {
  return { label, note, goal, times: 0 };
}

export function cellsFromLabels(labels: string[]): HabitCell[] {
  return padCells(labels.map((label) => makeCell(label)));
}

export function padCells(cells: HabitCell[]): HabitCell[] {
  const next = cells.map((c) => ({
    label: c.label ?? "",
    note: c.note ?? "",
    goal: c.goal ?? 0,
    times: 0,
  }));
  while (next.length < 9) next.push(makeCell(""));
  return next.slice(0, 9);
}

export function cloneCellsAsTemplate(cells: HabitCell[]): HabitCell[] {
  return padCells(cells);
}

export function normalizeUserTemplates(raw: unknown): UserTemplate[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 20).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const rec = item as Partial<UserTemplate> & { cells?: unknown };
    const name = typeof rec.name === "string" ? rec.name.trim() : "";
    if (!name) return [];
    const cellsRaw = Array.isArray(rec.cells) ? rec.cells : [];
    const cells = padCells(
      cellsRaw.map((c) =>
        typeof c === "string"
          ? makeCell(c)
          : makeCell(
              (c as HabitCell).label ?? "",
              (c as HabitCell).note ?? "",
              (c as HabitCell).goal ?? 0,
            ),
      ),
    );
    return [
      {
        id: typeof rec.id === "string" && rec.id ? rec.id : `tpl-${name}`,
        name,
        cells,
      },
    ];
  });
}

export function normalizeHabits(
  raw: HabitsByPeriod | Record<HabitPeriod, string[] | HabitCell[]>,
): HabitsByPeriod {
  const out = {} as HabitsByPeriod;
  for (const period of ["daily", "weekly", "monthly"] as HabitPeriod[]) {
    const list = raw[period] ?? [];
    out[period] = list.map((item) =>
      typeof item === "string"
        ? makeCell(item)
        : {
            label: item.label ?? "",
            note: item.note ?? "",
            goal: item.goal ?? 0,
            times: item.times ?? 0,
          },
    );
    while (out[period].length < 9) out[period].push(makeCell(""));
    out[period] = out[period].slice(0, 9);
  }
  return out;
}

export function withFreeStamp(
  stamps: CellStamps,
  enabled: boolean,
  dateKey: string,
): CellStamps {
  if (!enabled) return stamps;
  if (stamps[FREE_INDEX]) return stamps;
  return { ...stamps, [FREE_INDEX]: dateKey };
}

export function stampCount(stamps: CellStamps): number {
  return Object.keys(stamps).length;
}

export function normalizeBoardHistory(list: BoardArchive[] | undefined): BoardArchive[] {
  return (list ?? []).slice(0, 36).map((item) => ({
    ...item,
    habits: (item.habits ?? []).map((h: HabitCell | string) =>
      typeof h === "string"
        ? makeCell(h)
        : {
            label: h.label ?? "",
            note: h.note ?? "",
            goal: h.goal ?? 0,
            times: h.times ?? 0,
          },
    ),
    stamps: item.stamps ?? {},
  }));
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
}

export function loadState(): AppPersist | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppPersist>;
    if (!parsed.habitsByPeriod || !parsed.stampsByPeriod) return null;
    return {
      habitsByPeriod: normalizeHabits(parsed.habitsByPeriod),
      stampsByPeriod: parsed.stampsByPeriod,
      periodKeys: parsed.periodKeys ?? {
        daily: "",
        weekly: "",
        monthly: "",
      },
      dailyLog: parsed.dailyLog ?? {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        reminders: {
          ...DEFAULT_REMINDERS,
          ...parsed.settings?.reminders,
        },
        freeSpace: parsed.settings?.freeSpace ?? true,
        reachNotify: parsed.settings?.reachNotify ?? true,
        theme: parsed.settings?.theme ?? "sage",
      },
      lastReminderSent: parsed.lastReminderSent ?? {},
      boardHistory: normalizeBoardHistory(parsed.boardHistory),
      userTemplates: normalizeUserTemplates(parsed.userTemplates),
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function saveState(state: AppPersist): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // quota / private mode
  }
}
