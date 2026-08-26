import type {
  AchievementId,
  BoardSize,
  HabitCategoryId,
} from "@habit-bingo/types";
import {
  ACHIEVEMENT_IDS,
  cellCount,
  freeIndexFor,
} from "@habit-bingo/types";
import type { HabitCell } from "./storage";

export type AchievementMap = Partial<Record<AchievementId, string>>;

export type AchievementContext = {
  streak: number;
  lifetimeBingoLines: number;
  hasAnyStamp: boolean;
  perfectDay: boolean;
  stampedCategories: Set<HabitCategoryId>;
  unlocked: AchievementMap;
};

export function isPerfectDay(
  habits: HabitCell[],
  stamps: Record<number, string>,
  skips: number[],
  freeSpace: boolean,
  size: BoardSize,
): boolean {
  const fi = freeIndexFor(size);
  const skipSet = new Set(skips);
  const total = cellCount(size);
  for (let i = 0; i < total; i++) {
    if (habits[i]?.frozen) continue;
    if (freeSpace && fi != null && i === fi) continue;
    if (i in stamps) continue;
    if (skipSet.has(i)) continue;
    return false;
  }
  return true;
}

export function collectStampedCategories(
  habits: HabitCell[],
  dailyLog: Record<string, number[]>,
): Set<HabitCategoryId> {
  const out = new Set<HabitCategoryId>();
  for (const indices of Object.values(dailyLog)) {
    for (const i of indices) {
      const cat = habits[i]?.category;
      if (cat) out.add(cat);
    }
  }
  return out;
}

/** Returns newly unlocked achievement ids */
export function evaluateAchievements(ctx: AchievementContext): AchievementId[] {
  const newly: AchievementId[] = [];
  const now = new Date().toISOString();

  const candidates: Array<{ id: AchievementId; ok: boolean }> = [
    { id: "first_stamp", ok: ctx.hasAnyStamp },
    { id: "first_bingo", ok: ctx.lifetimeBingoLines >= 1 },
    { id: "streak_3", ok: ctx.streak >= 3 },
    { id: "streak_7", ok: ctx.streak >= 7 },
    { id: "streak_14", ok: ctx.streak >= 14 },
    { id: "streak_30", ok: ctx.streak >= 30 },
    { id: "lines_5", ok: ctx.lifetimeBingoLines >= 5 },
    { id: "lines_20", ok: ctx.lifetimeBingoLines >= 20 },
    { id: "perfect_day", ok: ctx.perfectDay },
    { id: "category_health", ok: ctx.stampedCategories.has("health") },
    { id: "category_study", ok: ctx.stampedCategories.has("study") },
    { id: "category_chores", ok: ctx.stampedCategories.has("chores") },
    { id: "category_work", ok: ctx.stampedCategories.has("work") },
    { id: "category_mind", ok: ctx.stampedCategories.has("mind") },
  ];

  for (const c of candidates) {
    if (!c.ok) continue;
    if (ctx.unlocked[c.id]) continue;
    newly.push(c.id);
  }

  void now;
  void ACHIEVEMENT_IDS;
  return newly;
}

export function unlockAchievements(
  prev: AchievementMap,
  ids: AchievementId[],
): AchievementMap {
  if (ids.length === 0) return prev;
  const next = { ...prev };
  const at = new Date().toISOString();
  for (const id of ids) {
    if (!next[id]) next[id] = at;
  }
  return next;
}
