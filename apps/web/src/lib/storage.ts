import type {
  AchievementId,
  BoardSize,
  DifficultyId,
  HabitCategoryId,
  HabitPeriod,
  ReminderPref,
  ReminderSlot,
  ReminderSlotId,
  Settings,
  ThemeId,
} from "@habit-bingo/types";
import {
  BOARD_SIZE,
  cellCount,
  DIFFICULTY_PRESETS,
  freeIndexFor,
  isBoardSize,
  isHabitCategory,
  MAX_BOARD_HISTORY,
  MAX_USER_TEMPLATES,
  PERIODS,
  REMINDER_SLOTS,
} from "@habit-bingo/types";
import { emptyPeriodKeys } from "@habit-bingo/utils";
import type { AchievementMap } from "./achievements";

const KEY = "habitbingo:v1";

export { freeIndexFor };

export type CellStamps = Record<number, string>;

export type HabitCell = {
  label: string;
  note: string;
  goal: number;
  times: number;
  category: HabitCategoryId | null;
  frozen: boolean;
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
  size?: BoardSize;
};

export type UserTemplate = {
  id: string;
  name: string;
  cells: HabitCell[];
};

export type UndoSnapshot = {
  habitsByPeriod: HabitsByPeriod;
  stampsByPeriod: StampsByPeriod;
  dailyLog: Record<string, number[]>;
};

export type AppPersist = {
  habitsByPeriod: HabitsByPeriod;
  stampsByPeriod: StampsByPeriod;
  periodKeys: Record<HabitPeriod, string>;
  dailyLog: Record<string, number[]>;
  settings: Settings;
  lastReminderSent: Partial<Record<HabitPeriod | ReminderSlotId, string>>;
  boardHistory?: BoardArchive[];
  userTemplates?: UserTemplate[];
  /** 日付 → 今日だけ休みのマス index */
  dailySkips?: Record<string, number[]>;
  achievements?: AchievementMap;
  lifetimeBingoLines?: number;
  updatedAt?: number;
};

export const DEFAULT_REMINDERS: Record<HabitPeriod, ReminderPref> = {
  daily: { enabled: false, time: "21:00" },
  weekly: { enabled: false, time: "18:00" },
  monthly: { enabled: false, time: "18:00" },
};

export const DEFAULT_DAILY_SLOTS: Record<ReminderSlotId, ReminderSlot> = {
  morning: { enabled: false, time: "08:00" },
  noon: { enabled: false, time: "12:30" },
  night: { enabled: false, time: "21:00" },
};

export const DEFAULT_SETTINGS: Settings = {
  size: BOARD_SIZE,
  resetMode: "monthly",
  reminders: DEFAULT_REMINDERS,
  freeSpace: true,
  reachNotify: true,
  theme: "sage",
  weekStart: 0,
  feedbackSound: true,
  feedbackHaptic: true,
  targetLines: 1,
  restDays: [],
  dailySlots: DEFAULT_DAILY_SLOTS,
  difficulty: "easy",
  onboardingDone: true,
};

function isDifficulty(value: unknown): value is DifficultyId {
  return value === "easy" || value === "normal" || value === "hard" || value === "custom";
}

export function applyDifficultyPreset(
  settings: Settings,
  difficulty: Exclude<DifficultyId, "custom">,
): Settings {
  const preset = DIFFICULTY_PRESETS[difficulty];
  return {
    ...settings,
    difficulty,
    freeSpace: preset.freeSpace,
    targetLines: preset.targetLines,
  };
}

export function inferDifficulty(settings: Settings): DifficultyId {
  for (const id of ["easy", "normal", "hard"] as const) {
    const p = DIFFICULTY_PRESETS[id];
    if (settings.freeSpace === p.freeSpace && settings.targetLines === p.targetLines) {
      return id;
    }
  }
  return "custom";
}

export const EMPTY_STAMPS: StampsByPeriod = {
  daily: {},
  weekly: {},
  monthly: {},
};

export function mergeSettings(raw?: Partial<Settings> | Settings): Settings {
  const slots = { ...DEFAULT_DAILY_SLOTS };
  for (const id of REMINDER_SLOTS) {
    slots[id] = {
      ...DEFAULT_DAILY_SLOTS[id],
      ...raw?.dailySlots?.[id],
    };
  }
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    reminders: {
      ...DEFAULT_REMINDERS,
      ...raw?.reminders,
    },
    freeSpace: raw?.freeSpace ?? DEFAULT_SETTINGS.freeSpace,
    reachNotify: raw?.reachNotify ?? DEFAULT_SETTINGS.reachNotify,
    theme: raw?.theme ?? DEFAULT_SETTINGS.theme,
    weekStart: raw?.weekStart === 1 ? 1 : 0,
    feedbackSound: raw?.feedbackSound ?? DEFAULT_SETTINGS.feedbackSound,
    feedbackHaptic: raw?.feedbackHaptic ?? DEFAULT_SETTINGS.feedbackHaptic,
    size: isBoardSize(raw?.size) ? raw!.size : DEFAULT_SETTINGS.size,
    targetLines: Math.max(0, Math.min(8, raw?.targetLines ?? DEFAULT_SETTINGS.targetLines)),
    restDays: Array.isArray(raw?.restDays) ? raw!.restDays.filter((d) => typeof d === "string") : [],
    dailySlots: slots,
    difficulty: isDifficulty(raw?.difficulty)
      ? raw!.difficulty
      : inferDifficulty({
          ...DEFAULT_SETTINGS,
          freeSpace: raw?.freeSpace ?? DEFAULT_SETTINGS.freeSpace,
          targetLines: Math.max(
            0,
            Math.min(8, raw?.targetLines ?? DEFAULT_SETTINGS.targetLines),
          ),
        }),
    // 既存データはオンボーディング済み扱い。新規のみ false を明示する
    onboardingDone: raw?.onboardingDone ?? true,
  };
}

export function upsertUserTemplate(
  list: UserTemplate[],
  name: string,
  cells: HabitCell[],
): UserTemplate[] {
  const nextCells = cells.map((c) => ({ ...normalizeCell(c), times: 0 }));
  const existing = list.find((t) => t.name === name);
  if (existing) {
    return list.map((t) => (t.id === existing.id ? { ...t, cells: nextCells } : t));
  }
  return [{ id: `tpl-${Date.now()}`, name, cells: nextCells }, ...list].slice(
    0,
    MAX_USER_TEMPLATES,
  );
}

export function makeCell(
  label: string,
  note = "",
  goal = 0,
  category: HabitCategoryId | null = null,
  frozen = false,
): HabitCell {
  return { label, note, goal, times: 0, category, frozen };
}

export function normalizeCell(raw: Partial<HabitCell> | string): HabitCell {
  if (typeof raw === "string") return makeCell(raw);
  return {
    label: raw.label ?? "",
    note: raw.note ?? "",
    goal: raw.goal ?? 0,
    times: raw.times ?? 0,
    category: isHabitCategory(raw.category) ? raw.category : null,
    frozen: Boolean(raw.frozen),
  };
}

export function cellsFromLabels(labels: string[], size: BoardSize = BOARD_SIZE): HabitCell[] {
  return padCells(
    labels.map((label) => makeCell(label)),
    size,
  );
}

/** Fisher–Yates */
export function shuffleCopy<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** プールから重複を避けつつ count 件ランダム選出（足りなければ周回） */
export function pickLabels(pool: string[], count: number): string[] {
  const cleaned = pool.map((s) => s.trim()).filter(Boolean);
  if (count <= 0) return [];
  if (cleaned.length === 0) return Array.from({ length: count }, () => "");
  const out: string[] = [];
  let bag = shuffleCopy(cleaned);
  while (out.length < count) {
    if (bag.length === 0) bag = shuffleCopy(cleaned);
    out.push(bag.pop()!);
  }
  return out;
}

/** 用意された項目からランダムに盤サイズ分を選んで HabitCell 化 */
export function cellsFromPool(pool: string[], size: BoardSize = BOARD_SIZE): HabitCell[] {
  return pickLabels(pool, cellCount(size)).map((label) => makeCell(label));
}

/**
 * 空マスをプールからランダム補充する。
 * 既存の非空ラベルは維持し、不足分だけ埋める。
 */
export function fillEmptyFromPool(
  cells: HabitCell[],
  pool: string[],
  size: BoardSize = BOARD_SIZE,
): HabitCell[] {
  const count = cellCount(size);
  const next = padCells(cells, size).map((c) => normalizeCell(c));
  const used = new Set(next.map((c) => c.label.trim()).filter(Boolean));
  const candidates = shuffleCopy(
    pool.map((s) => s.trim()).filter((s) => s && !used.has(s)),
  );
  let ci = 0;
  for (let i = 0; i < count; i++) {
    if (next[i].label.trim()) continue;
    let label = candidates[ci++];
    if (!label) {
      const fallback = pickLabels(pool, 1)[0] ?? "";
      label = fallback;
    }
    next[i] = makeCell(label);
  }
  return next;
}

export function padCells(cells: HabitCell[], size: BoardSize = BOARD_SIZE): HabitCell[] {
  const count = cellCount(size);
  const next = cells.map((c) => normalizeCell(c));
  while (next.length < count) next.push(makeCell(""));
  return next.slice(0, count);
}

export function cloneCellsAsTemplate(
  cells: HabitCell[],
  size: BoardSize = BOARD_SIZE,
): HabitCell[] {
  return padCells(cells, size).map((c) => ({ ...c, times: 0 }));
}

export function trimStampsToSize(stamps: CellStamps, size: BoardSize): CellStamps {
  const max = cellCount(size);
  const next: CellStamps = {};
  for (const [k, v] of Object.entries(stamps)) {
    const i = Number(k);
    if (Number.isFinite(i) && i >= 0 && i < max) next[i] = v;
  }
  return next;
}

export function resizeHabitsByPeriod(
  habits: HabitsByPeriod,
  size: BoardSize,
): HabitsByPeriod {
  const out = {} as HabitsByPeriod;
  for (const p of PERIODS) {
    out[p] = padCells(habits[p] ?? [], size);
  }
  return out;
}

export function resizeStampsByPeriod(
  stamps: StampsByPeriod,
  size: BoardSize,
  freeSpace: boolean,
  dateKey: string,
): StampsByPeriod {
  const out = {} as StampsByPeriod;
  for (const p of PERIODS) {
    out[p] = withFreeStamp(trimStampsToSize(stamps[p] ?? {}, size), freeSpace, dateKey, size);
  }
  return out;
}

export function reorderCells(cells: HabitCell[], from: number, to: number): HabitCell[] {
  if (from === to || from < 0 || to < 0 || from >= cells.length || to >= cells.length) {
    return cells;
  }
  const next = [...cells];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function normalizeUserTemplates(raw: unknown): UserTemplate[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_USER_TEMPLATES).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const rec = item as Partial<UserTemplate> & { cells?: unknown };
    const name = typeof rec.name === "string" ? rec.name.trim() : "";
    if (!name) return [];
    const cellsRaw = Array.isArray(rec.cells) ? rec.cells : [];
    const cells = cellsRaw.map((c) => ({
      ...normalizeCell(c as HabitCell | string),
      times: 0,
    }));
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
  size: BoardSize = BOARD_SIZE,
): HabitsByPeriod {
  const out = {} as HabitsByPeriod;
  for (const period of PERIODS) {
    const list = raw[period] ?? [];
    out[period] = padCells(
      list.map((item) => normalizeCell(item as HabitCell | string)),
      size,
    );
  }
  return out;
}

export function withFreeStamp(
  stamps: CellStamps,
  enabled: boolean,
  dateKey: string,
  size: BoardSize = BOARD_SIZE,
): CellStamps {
  const fi = freeIndexFor(size);
  if (fi == null) return stamps;
  if (!enabled) {
    if (!(fi in stamps)) return stamps;
    const copy = { ...stamps };
    delete copy[fi];
    return copy;
  }
  if (stamps[fi]) return stamps;
  return { ...stamps, [fi]: dateKey };
}

export function stampCount(stamps: CellStamps): number {
  return Object.keys(stamps).length;
}

export function normalizeBoardHistory(list: BoardArchive[] | undefined): BoardArchive[] {
  return (list ?? []).slice(0, MAX_BOARD_HISTORY).map((item) => ({
    ...item,
    habits: (item.habits ?? []).map((h: HabitCell | string) => normalizeCell(h)),
    size: isBoardSize(item.size) ? item.size : undefined,
    stamps: item.stamps ?? {},
  }));
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
}

export function deepCloneHabits(habits: HabitsByPeriod): HabitsByPeriod {
  return {
    daily: habits.daily.map((h) => ({ ...h })),
    weekly: habits.weekly.map((h) => ({ ...h })),
    monthly: habits.monthly.map((h) => ({ ...h })),
  };
}

export function deepCloneStamps(stamps: StampsByPeriod): StampsByPeriod {
  return {
    daily: { ...stamps.daily },
    weekly: { ...stamps.weekly },
    monthly: { ...stamps.monthly },
  };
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
      periodKeys: parsed.periodKeys ?? emptyPeriodKeys(),
      dailyLog: parsed.dailyLog ?? {},
      settings: mergeSettings(parsed.settings),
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

export type ProfileRecord = {
  id: string;
  name: string;
  data: AppPersist;
};

export type RootStore = {
  version: 2;
  activeProfileId: string;
  profiles: ProfileRecord[];
  updatedAt: number;
};

export function newProfileId(): string {
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyPersist(
  habits: HabitsByPeriod,
  opts?: { onboardingDone?: boolean },
): AppPersist {
  return {
    habitsByPeriod: normalizeHabits(habits),
    stampsByPeriod: { daily: {}, weekly: {}, monthly: {} },
    periodKeys: emptyPeriodKeys(),
    dailyLog: {},
    settings: {
      ...DEFAULT_SETTINGS,
      reminders: { ...DEFAULT_REMINDERS },
      dailySlots: { ...DEFAULT_DAILY_SLOTS },
      restDays: [],
      onboardingDone: opts?.onboardingDone ?? false,
      difficulty: "easy",
      freeSpace: true,
      targetLines: 1,
    },
    lastReminderSent: {},
    boardHistory: [],
    userTemplates: [],
    dailySkips: {},
    achievements: {},
    lifetimeBingoLines: 0,
    updatedAt: Date.now(),
  };
}

export function normalizePersist(raw: Partial<AppPersist>, habitsFallback: HabitsByPeriod): AppPersist {
  if (!raw.habitsByPeriod || !raw.stampsByPeriod) {
    return createEmptyPersist(habitsFallback);
  }
  const settings = mergeSettings(raw.settings);
  return {
    habitsByPeriod: normalizeHabits(raw.habitsByPeriod, settings.size),
    stampsByPeriod: {
      daily: trimStampsToSize(raw.stampsByPeriod.daily ?? {}, settings.size),
      weekly: trimStampsToSize(raw.stampsByPeriod.weekly ?? {}, settings.size),
      monthly: trimStampsToSize(raw.stampsByPeriod.monthly ?? {}, settings.size),
    },
    periodKeys: raw.periodKeys ?? emptyPeriodKeys(),
    dailyLog: raw.dailyLog ?? {},
    settings,
    lastReminderSent: raw.lastReminderSent ?? {},
    boardHistory: normalizeBoardHistory(raw.boardHistory),
    userTemplates: normalizeUserTemplates(raw.userTemplates),
    dailySkips: normalizeDailySkips(raw.dailySkips),
    achievements: normalizeAchievements(raw.achievements),
    lifetimeBingoLines: Math.max(0, Number(raw.lifetimeBingoLines) || 0),
    updatedAt: raw.updatedAt ?? Date.now(),
  };
}

export function normalizeDailySkips(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number[]> = {};
  for (const [day, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    out[day] = list.filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  }
  return out;
}

export function normalizeAchievements(raw: unknown): AchievementMap {
  if (!raw || typeof raw !== "object") return {};
  const out: AchievementMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && v) out[k as AchievementId] = v;
  }
  return out;
}

export function createDefaultRoot(habits: HabitsByPeriod): RootStore {
  const id = newProfileId();
  return {
    version: 2,
    activeProfileId: id,
    profiles: [{ id, name: "メイン", data: createEmptyPersist(habits, { onboardingDone: false }) }],
    updatedAt: Date.now(),
  };
}

function isRootStore(raw: unknown): raw is RootStore {
  return Boolean(
    raw &&
      typeof raw === "object" &&
      (raw as RootStore).version === 2 &&
      Array.isArray((raw as RootStore).profiles),
  );
}

export function loadRoot(habitsFallback: HabitsByPeriod): RootStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createDefaultRoot(habitsFallback);
    const parsed = JSON.parse(raw) as unknown;
    if (isRootStore(parsed)) {
      const profiles = parsed.profiles
        .slice(0, 5)
        .map((p) => ({
          id: p.id || newProfileId(),
          name: (p.name || "プロファイル").trim() || "プロファイル",
          data: normalizePersist(p.data ?? {}, habitsFallback),
        }));
      if (profiles.length === 0) return createDefaultRoot(habitsFallback);
      const active =
        profiles.find((p) => p.id === parsed.activeProfileId)?.id ?? profiles[0].id;
      return {
        version: 2,
        activeProfileId: active,
        profiles,
        updatedAt: parsed.updatedAt ?? Date.now(),
      };
    }
    const legacy = parsed as Partial<AppPersist>;
    if (legacy.habitsByPeriod && legacy.stampsByPeriod) {
      const id = newProfileId();
      return {
        version: 2,
        activeProfileId: id,
        profiles: [
          {
            id,
            name: "メイン",
            data: normalizePersist(legacy, habitsFallback),
          },
        ],
        updatedAt: legacy.updatedAt ?? Date.now(),
      };
    }
  } catch {
    // ignore
  }
  return createDefaultRoot(habitsFallback);
}

export function saveRoot(root: RootStore): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...root, updatedAt: Date.now() }));
  } catch {
    // quota / private mode
  }
}

export function clearLocalStorage(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function activeProfile(root: RootStore): ProfileRecord {
  return (
    root.profiles.find((p) => p.id === root.activeProfileId) ?? root.profiles[0]
  );
}

export function withActiveData(root: RootStore, data: AppPersist): RootStore {
  return {
    ...root,
    updatedAt: Date.now(),
    profiles: root.profiles.map((p) =>
      p.id === root.activeProfileId ? { ...p, data: { ...data, updatedAt: Date.now() } } : p,
    ),
  };
}

/** Accept RootStore or legacy AppPersist from cloud / import */
export function coerceRoot(raw: unknown, habitsFallback: HabitsByPeriod): RootStore {
  if (isRootStore(raw)) {
    const profiles = raw.profiles.slice(0, 5).map((p) => ({
      id: p.id || newProfileId(),
      name: (p.name || "プロファイル").trim() || "プロファイル",
      data: normalizePersist(p.data ?? {}, habitsFallback),
    }));
    if (profiles.length === 0) return createDefaultRoot(habitsFallback);
    const active = profiles.find((p) => p.id === raw.activeProfileId)?.id ?? profiles[0].id;
    return {
      version: 2,
      activeProfileId: active,
      profiles,
      updatedAt: raw.updatedAt ?? Date.now(),
    };
  }
  const legacy = raw as Partial<AppPersist>;
  if (legacy?.habitsByPeriod && legacy?.stampsByPeriod) {
    const id = newProfileId();
    return {
      version: 2,
      activeProfileId: id,
      profiles: [{ id, name: "メイン", data: normalizePersist(legacy, habitsFallback) }],
      updatedAt: legacy.updatedAt ?? Date.now(),
    };
  }
  return createDefaultRoot(habitsFallback);
}
