import type { BoardSize, HabitPeriod } from "@habit-bingo/types";
import { BOARD_SIZE, freeIndexFor } from "@habit-bingo/types";
import { toDateKey } from "@habit-bingo/utils";
import type {
  CalendarStamp,
  HabitCell,
  HabitsByPeriod,
  StampsByPeriod,
} from "./storage";

export function nextStampPress(
  cell: HabitCell | undefined,
  currentlyOn: boolean,
): { nextOn: boolean; nextTimes: number } {
  const goal = cell?.goal ?? 0;
  const times = cell?.times ?? 0;
  if (!currentlyOn) return { nextOn: true, nextTimes: 1 };
  if (goal > 0 && times < goal) return { nextOn: true, nextTimes: times + 1 };
  return { nextOn: false, nextTimes: 0 };
}

export function setCellTimes(
  habits: HabitsByPeriod,
  period: HabitPeriod,
  index: number,
  times: number,
): HabitsByPeriod {
  const list = [...habits[period]];
  const current = list[index];
  if (!current) return habits;
  list[index] = { ...current, times };
  return { ...habits, [period]: list };
}

export function setStampAt(
  stamps: StampsByPeriod,
  period: HabitPeriod,
  index: number,
  on: boolean,
  dateKey = toDateKey(),
): StampsByPeriod {
  const current = { ...stamps[period] };
  if (on) current[index] = dateKey;
  else delete current[index];
  return { ...stamps, [period]: current };
}

export function patchDailyLog(
  log: Record<string, number[]>,
  day: string,
  index: number,
  on: boolean,
  freeSpace: boolean,
  size: BoardSize = BOARD_SIZE,
): Record<string, number[]> {
  const current = new Set(log[day] ?? []);
  if (on) current.add(index);
  else current.delete(index);
  const fi = freeIndexFor(size);
  if (freeSpace && fi != null) current.add(fi);
  const next = { ...log };
  if (current.size === 0) delete next[day];
  else next[day] = [...current].sort((a, b) => a - b);
  return next;
}

export function patchPeriodLog(
  log: Record<string, CalendarStamp[]>,
  day: string,
  stamp: CalendarStamp,
  on: boolean,
): Record<string, CalendarStamp[]> {
  const current = (log[day] ?? []).filter(
    (item) => !(item.period === stamp.period && item.index === stamp.index),
  );
  if (on) current.push(stamp);
  const next = { ...log };
  if (current.length === 0) delete next[day];
  else next[day] = current;
  return next;
}

export function todayKey(): string {
  return toDateKey();
}
