import type { HabitPeriod, ReminderPref, ReminderSlot, ReminderSlotId } from "@habit-bingo/types";
import { PERIOD_LABEL, REMINDER_SLOT_LABEL } from "@habit-bingo/types";
import { lastDayOfMonthKey, toDateKey } from "@habit-bingo/utils";

function parseTime(time: string): { hours: number; minutes: number } {
  const [h, m] = time.split(":").map(Number);
  return { hours: h ?? 21, minutes: m ?? 0 };
}

function isReminderDay(period: HabitPeriod, now = new Date()): boolean {
  if (period === "daily") return true;
  if (period === "weekly") return now.getDay() === 0;
  return toDateKey(now) === lastDayOfMonthKey(now);
}

export function isReminderDue(
  period: HabitPeriod,
  pref: ReminderPref,
  now = new Date(),
): boolean {
  if (!pref.enabled) return false;
  if (!isReminderDay(period, now)) return false;
  const { hours, minutes } = parseTime(pref.time);
  const due = new Date(now);
  due.setHours(hours, minutes, 0, 0);
  return now.getTime() >= due.getTime();
}

export function isSlotDue(slot: ReminderSlot, now = new Date()): boolean {
  if (!slot.enabled) return false;
  const { hours, minutes } = parseTime(slot.time);
  const due = new Date(now);
  due.setHours(hours, minutes, 0, 0);
  return now.getTime() >= due.getTime();
}

export function msUntilReminder(
  period: HabitPeriod,
  pref: ReminderPref,
  now = new Date(),
): number | null {
  if (!pref.enabled) return null;
  const { hours, minutes } = parseTime(pref.time);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);

  if (period === "daily") {
    if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
    return next.getTime() - now.getTime();
  }

  if (period === "weekly") {
    const daysUntilSunday = (7 - now.getDay()) % 7;
    next.setDate(now.getDate() + daysUntilSunday);
    next.setHours(hours, minutes, 0, 0);
    if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 7);
    return next.getTime() - now.getTime();
  }

  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  last.setHours(hours, minutes, 0, 0);
  if (last.getTime() <= now.getTime()) {
    const nextLast = new Date(now.getFullYear(), now.getMonth() + 2, 0);
    nextLast.setHours(hours, minutes, 0, 0);
    return nextLast.getTime() - now.getTime();
  }
  return last.getTime() - now.getTime();
}

export function msUntilSlot(slot: ReminderSlot, now = new Date()): number | null {
  if (!slot.enabled) return null;
  const { hours, minutes } = parseTime(slot.time);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}

export async function requestNotifyPermission(): Promise<boolean> {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function sendAppNotification(body: string, title = "習慣ビンゴ"): void {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    // ignore
  }
}

export function sendReminderNotification(
  period: HabitPeriod,
  remaining: number,
): void {
  sendAppNotification(
    remaining <= 0
      ? `${PERIOD_LABEL[period]}は達成済みです`
      : `${PERIOD_LABEL[period]}のリマインダー — 残り${remaining}マス`,
  );
}

export function sendSlotNotification(slotId: ReminderSlotId, remaining: number): void {
  const label = REMINDER_SLOT_LABEL[slotId];
  sendAppNotification(
    remaining <= 0
      ? `${label}の目標は達成済みです`
      : `${label}のリマインダー — 残り${remaining}マス`,
  );
}

export function sendReachNotification(period: HabitPeriod, reachCount: number): void {
  sendAppNotification(
    `${PERIOD_LABEL[period]} リーチ×${reachCount} — あと1マスでビンゴ`,
  );
}

export function reminderBody(period: HabitPeriod, remaining: number): string {
  return remaining <= 0
    ? `${PERIOD_LABEL[period]}は達成済みです`
    : `${PERIOD_LABEL[period]}のリマインダー — 残り${remaining}マス`;
}

export function slotReminderBody(slotId: ReminderSlotId, remaining: number): string {
  const label = REMINDER_SLOT_LABEL[slotId];
  return remaining <= 0
    ? `${label}の目標は達成済みです`
    : `${label}のリマインダー — 残り${remaining}マス`;
}
