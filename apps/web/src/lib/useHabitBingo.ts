import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AchievementId,
  BoardSize,
  DifficultyId,
  HabitPeriod,
  ReminderSlotId,
  Screen,
  Settings,
} from "@habit-bingo/types";
import {
  cellCount,
  DIFFICULTY_LABEL,
  freeIndexFor,
  MAX_BOARD_HISTORY,
  MAX_PROFILES,
  MAX_UNDO,
  PERIODS,
  REMINDER_SLOTS,
} from "@habit-bingo/types";
import {
  collectStampedCategories,
  evaluateAchievements,
  isPerfectDay,
  unlockAchievements,
  type AchievementMap,
} from "./achievements";
import {
  calcStreak,
  completedLines,
  currentPeriodKeys,
  emptyPeriodKeys,
  lastNDayStats,
  periodKey,
  remainingCells,
  todaySummaryLine,
} from "@habit-bingo/utils";
import { DEFAULT_HABIT_POOLS, DEFAULT_HABITS, TEMPLATES } from "../constants";
import { visibleStamps } from "./bingo";
import {
  nextStampPress,
  patchDailyLog,
  patchPeriodLog,
  setCellTimes,
  setStampAt,
  todayKey,
} from "./cellToggle";
import {
  exportCurrentState,
  parseImportJson,
  readFileAsText,
} from "./exportImport";
import { feedbackBingo, feedbackReach, feedbackStamp } from "./feedback";
import {
  isReminderDue,
  isSlotDue,
  msUntilReminder,
  msUntilSlot,
  reminderBody,
  sendReminderNotification,
  sendSlotNotification,
  slotReminderBody,
} from "./reminders";
import {
  activeProfile as getActiveProfile,
  applyDifficultyPreset,
  applyTheme,
  cellsFromPool,
  fillEmptyFromPool,
  clearLocalStorage,
  coerceRoot,
  createDefaultRoot,
  createEmptyPersist,
  deepCloneHabits,
  deepCloneStamps,
  DEFAULT_SETTINGS,
  EMPTY_STAMPS,
  inferDifficulty,
  loadRoot,
  mergeSettings,
  newProfileId,
  normalizeGoalAchievements,
  normalizeAchievements,
  normalizeDailySkips,
  normalizeHabits,
  normalizePeriodGoalAchievements,
  normalizePeriodLog,
  normalizeUserTemplates,
  padCells,
  resizeHabitsByPeriod,
  resizeStampsByPeriod,
  saveRoot,
  upsertUserTemplate,
  withFreeStamp,
  type AppPersist,
  type BoardArchive,
  type CalendarStamp,
  type GoalAchievement,
  type HabitCell,
  type HabitsByPeriod,
  type PeriodGoalAchievements,
  type ProfileRecord,
  type RootStore,
  type StampsByPeriod,
  type UndoSnapshot,
  type UserTemplate,
} from "./storage";
import { useAuthSync } from "./useAuthSync";

export function syncStatusLabel(
  configured: boolean,
  status: string,
  hasUser: boolean,
  online: boolean,
): string {
  if (!online) return "オフライン（端末のみ）";
  if (!configured) return "未設定";
  if (status === "syncing") return "同期中…";
  if (status === "synced") return "同期済み";
  if (status === "error") return "同期エラー";
  return hasUser ? "接続中" : "未ログイン";
}

export function useHabitBingo() {
  const initialRoot = useMemo(() => loadRoot(DEFAULT_HABITS), []);
  const initialData = useMemo(() => getActiveProfile(initialRoot).data, [initialRoot]);
  const isTodayView = new URLSearchParams(window.location.search).get("view") === "today";
  const [screen, setScreen] = useState<Screen>("home");
  const [period, setPeriod] = useState<HabitPeriod>("daily");
  const [profiles, setProfiles] = useState<ProfileRecord[]>(initialRoot.profiles);
  const [activeProfileId, setActiveProfileId] = useState(initialRoot.activeProfileId);
  const [habitsByPeriod, setHabitsByPeriod] = useState<HabitsByPeriod>(
    initialData.habitsByPeriod,
  );
  const [stampsByPeriod, setStampsByPeriod] = useState<StampsByPeriod>(() => {
    const base = initialData.stampsByPeriod ?? EMPTY_STAMPS;
    const free = initialData.settings.freeSpace ?? true;
    const size = initialData.settings.size ?? 3;
    const next = { ...base };
    for (const p of PERIODS) {
      next[p] = withFreeStamp(base[p] ?? {}, free, todayKey(), size);
    }
    return next;
  });
  const [periodKeys, setPeriodKeys] = useState<Record<HabitPeriod, string>>(
    initialData.periodKeys ?? emptyPeriodKeys(),
  );
  const [dailyLog, setDailyLog] = useState<Record<string, number[]>>(initialData.dailyLog ?? {});
  const [periodLog, setPeriodLog] = useState<Record<string, CalendarStamp[]>>(
    () => normalizePeriodLog(initialData.periodLog),
  );
  const [goalAchievements, setGoalAchievements] = useState<Record<string, GoalAchievement>>(
    () => normalizeGoalAchievements(initialData.goalAchievements),
  );
  const [periodGoalAchievements, setPeriodGoalAchievements] =
    useState<PeriodGoalAchievements>(() =>
      normalizePeriodGoalAchievements(initialData.periodGoalAchievements),
    );
  const [settings, setSettings] = useState<Settings>(initialData.settings ?? DEFAULT_SETTINGS);
  const [lastReminderSent, setLastReminderSent] = useState<
    Partial<Record<HabitPeriod | ReminderSlotId, string>>
  >(initialData.lastReminderSent ?? {});
  const [boardHistory, setBoardHistory] = useState<BoardArchive[]>(initialData.boardHistory ?? []);
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>(initialData.userTemplates ?? []);
  const [dailySkips, setDailySkips] = useState<Record<string, number[]>>(
    normalizeDailySkips(initialData.dailySkips),
  );
  const [achievements, setAchievements] = useState<AchievementMap>(
    normalizeAchievements(initialData.achievements),
  );
  const [lifetimeBingoLines, setLifetimeBingoLines] = useState(
    Math.max(0, Number(initialData.lifetimeBingoLines) || 0),
  );
  const [newAchievement, setNewAchievement] = useState<AchievementId | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [goalBanner, setGoalBanner] = useState<string | null>(null);
  const [celeb, setCeleb] = useState<{
    line: number[];
    count: number;
    perfect?: boolean;
    allLines?: number[][];
  } | null>(null);
  const [resetPeriod, setResetPeriod] = useState<HabitPeriod | null>(null);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  const habitsRef = useRef(habitsByPeriod);
  const stampsRef = useRef(stampsByPeriod);
  const logRef = useRef(dailyLog);
  const periodLogRef = useRef(periodLog);
  const goalAchievementsRef = useRef(goalAchievements);
  const periodGoalAchievementsRef = useRef(periodGoalAchievements);
  habitsRef.current = habitsByPeriod;
  stampsRef.current = stampsByPeriod;
  logRef.current = dailyLog;
  periodLogRef.current = periodLog;
  goalAchievementsRef.current = goalAchievements;
  periodGoalAchievementsRef.current = periodGoalAchievements;

  const pushUndo = useCallback(() => {
    const snap: UndoSnapshot = {
      habitsByPeriod: deepCloneHabits(habitsRef.current),
      stampsByPeriod: deepCloneStamps(stampsRef.current),
      dailyLog: { ...logRef.current },
      periodLog: Object.fromEntries(
        Object.entries(periodLogRef.current).map(([day, stamps]) => [
          day,
          stamps.map((stamp) => ({ ...stamp })),
        ]),
      ),
      goalAchievements: Object.fromEntries(
        Object.entries(goalAchievementsRef.current).map(([day, achievement]) => [
          day,
          { ...achievement },
        ]),
      ),
      periodGoalAchievements: {
        daily: { ...periodGoalAchievementsRef.current.daily },
        weekly: { ...periodGoalAchievementsRef.current.weekly },
        monthly: { ...periodGoalAchievementsRef.current.monthly },
      },
    };
    setUndoStack((prev) => [...prev, snap].slice(-MAX_UNDO));
  }, []);

  const undo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const snap = next.pop()!;
      setHabitsByPeriod(snap.habitsByPeriod);
      setStampsByPeriod(snap.stampsByPeriod);
      setDailyLog(snap.dailyLog);
      setPeriodLog(snap.periodLog);
      setGoalAchievements(snap.goalAchievements);
      setPeriodGoalAchievements(snap.periodGoalAchievements);
      return next;
    });
  }, []);

  const persist = useMemo<AppPersist>(
    () => ({
      habitsByPeriod,
      stampsByPeriod,
      periodKeys,
      dailyLog,
      periodLog,
      goalAchievements,
      periodGoalAchievements,
      settings,
      lastReminderSent,
      boardHistory,
      userTemplates,
      dailySkips,
      achievements,
      lifetimeBingoLines,
      updatedAt: Date.now(),
    }),
    [
      habitsByPeriod,
      stampsByPeriod,
      periodKeys,
      dailyLog,
      periodLog,
      goalAchievements,
      periodGoalAchievements,
      settings,
      lastReminderSent,
      boardHistory,
      userTemplates,
      dailySkips,
      achievements,
      lifetimeBingoLines,
    ],
  );

  const root = useMemo<RootStore>(
    () => ({
      version: 2,
      activeProfileId,
      profiles: profiles.map((p) =>
        p.id === activeProfileId ? { ...p, data: persist } : p,
      ),
      updatedAt: Date.now(),
    }),
    [activeProfileId, profiles, persist],
  );

  const applyActiveData = useCallback((next: AppPersist) => {
    const size = mergeSettings(next.settings).size;
    setHabitsByPeriod(normalizeHabits(next.habitsByPeriod, size));
    setStampsByPeriod(next.stampsByPeriod);
    setPeriodKeys(next.periodKeys);
    setDailyLog(next.dailyLog);
    setPeriodLog(normalizePeriodLog(next.periodLog));
    setGoalAchievements(normalizeGoalAchievements(next.goalAchievements));
    setPeriodGoalAchievements(
      normalizePeriodGoalAchievements(next.periodGoalAchievements),
    );
    setSettings(mergeSettings(next.settings));
    setLastReminderSent(next.lastReminderSent ?? {});
    setBoardHistory(next.boardHistory ?? []);
    setUserTemplates(normalizeUserTemplates(next.userTemplates));
    setDailySkips(normalizeDailySkips(next.dailySkips));
    setAchievements(normalizeAchievements(next.achievements));
    setLifetimeBingoLines(Math.max(0, Number(next.lifetimeBingoLines) || 0));
    setNewAchievement(null);
    setUndoStack([]);
  }, []);

  const applyRoot = useCallback(
    (nextRaw: RootStore) => {
      const next = coerceRoot(nextRaw, DEFAULT_HABITS);
      setProfiles(next.profiles);
      setActiveProfileId(next.activeProfileId);
      const data = getActiveProfile(next).data;
      applyActiveData(data);
    },
    [applyActiveData],
  );

  const sync = useAuthSync(root, applyRoot);

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const didPeriodResetRef = useRef(false);
  useEffect(() => {
    if (didPeriodResetRef.current) return;
    didPeriodResetRef.current = true;
    const nowKeys = currentPeriodKeys(new Date(), settings.weekStart);
    const resets: HabitPeriod[] = [];
    const archives: BoardArchive[] = [];
    setStampsByPeriod((prev) => {
      const next = { ...prev };
      for (const p of PERIODS) {
        const prevKey = periodKeys[p];
        if (!prevKey) continue;
        if (prevKey === nowKeys[p]) continue;
        archives.push({
          id: `${p}-${prevKey}-${Date.now()}`,
          period: p,
          key: prevKey,
          stamps: { ...prev[p] },
          habits: habitsByPeriod[p].map((h) => ({ ...h })),
          savedAt: new Date().toISOString(),
          size: settings.size,
        });
        {
          const fi = freeIndexFor(settings.size);
          next[p] =
            settings.freeSpace && fi != null ? { [fi]: todayKey() } : {};
        }
        resets.push(p);
      }
      return next;
    });
    if (archives.length > 0) {
      setBoardHistory((prev) => [...archives, ...prev].slice(0, MAX_BOARD_HISTORY));
    }
    if (resets.length > 0) {
      setHabitsByPeriod((prev) => {
        const next = { ...prev };
        for (const p of resets) {
          next[p] = next[p].map((h) => ({ ...h, times: 0 }));
        }
        return next;
      });
    }
    setPeriodKeys(nowKeys);
    if (resets.length > 0) {
      const rank: HabitPeriod[] = ["monthly", "weekly", "daily"];
      setResetPeriod(rank.find((p) => resets.includes(p)) ?? resets[0]);
    }
  }, []);

  const prevFreeRef = useRef(settings.freeSpace);
  useEffect(() => {
    if (prevFreeRef.current === settings.freeSpace) return;
    prevFreeRef.current = settings.freeSpace;
    setStampsByPeriod((prev) => {
      const next = { ...prev };
      for (const p of PERIODS) {
        if (!settings.freeSpace) {
          const fi = freeIndexFor(settings.size);
          const stamps = { ...prev[p] };
          if (fi != null) delete stamps[fi];
          next[p] = stamps;
        } else {
          next[p] = withFreeStamp(prev[p], true, todayKey(), settings.size);
        }
      }
      return next;
    });
  }, [settings.freeSpace, settings.weekStart, settings.size]);

  useEffect(() => {
    saveRoot(root);
  }, [root]);

  const streak = useMemo(
    () => calcStreak(dailyLog, settings.restDays),
    [dailyLog, settings.restDays],
  );

  const boardSize = settings.size;
  const totalCells = cellCount(boardSize);
  const freeIdx = freeIndexFor(boardSize);

  const dailyShown = useMemo(
    () =>
      visibleStamps(
        stampsByPeriod.daily,
        settings.freeSpace,
        "daily",
        settings.weekStart,
        boardSize,
      ),
    [stampsByPeriod.daily, settings.freeSpace, settings.weekStart, boardSize],
  );
  const dailyLines = useMemo(
    () => completedLines(dailyShown, boardSize).length,
    [dailyShown, boardSize],
  );
  const todaySkips = dailySkips[todayKey()] ?? [];
  const todaySkipSet = useMemo(() => new Set(todaySkips), [todaySkips]);
  const dailyDone = Object.keys(dailyShown).length;
  const dailyEffectiveDone = Math.min(
    totalCells,
    new Set([...Object.keys(dailyShown).map(Number), ...todaySkips]).size,
  );
  const summary = todaySummaryLine(dailyEffectiveDone, totalCells);

  const weekShown = useMemo(
    () =>
      visibleStamps(
        stampsByPeriod.weekly,
        settings.freeSpace,
        "weekly",
        settings.weekStart,
        boardSize,
      ),
    [stampsByPeriod.weekly, settings.freeSpace, settings.weekStart, boardSize],
  );
  const weekDone = Object.keys(weekShown).length;
  const monthShown = useMemo(
    () =>
      visibleStamps(
        stampsByPeriod.monthly,
        settings.freeSpace,
        "monthly",
        settings.weekStart,
        boardSize,
      ),
    [stampsByPeriod.monthly, settings.freeSpace, settings.weekStart, boardSize],
  );
  const monthLines = useMemo(
    () => completedLines(monthShown, boardSize).length,
    [monthShown, boardSize],
  );

  const dayStats = useMemo(
    () => lastNDayStats(dailyLog, 14, totalCells, settings.restDays),
    [dailyLog, settings.restDays, totalCells],
  );
  const weekStats = useMemo(
    () => lastNDayStats(dailyLog, 7, totalCells, settings.restDays),
    [dailyLog, settings.restDays, totalCells],
  );

  const isRestToday = settings.restDays.includes(todayKey());
  const targetMet =
    settings.targetLines <= 0 ? null : dailyLines >= settings.targetLines;

  useEffect(() => {
    if (!targetMet || settings.targetLines <= 0) return;
    const day = todayKey();
    const existing = goalAchievements[day];
    if (existing && existing.targetLines >= settings.targetLines) return;
    setGoalAchievements((prev) => ({
      ...prev,
      [day]: {
        targetLines: settings.targetLines,
        difficulty: settings.difficulty,
        achievedAt: prev[day]?.achievedAt ?? new Date().toISOString(),
      },
    }));
    setPeriodGoalAchievements((prev) => ({
      ...prev,
      daily: {
        ...prev.daily,
        [day]: {
          targetLines: settings.targetLines,
          difficulty: settings.difficulty,
          achievedAt: prev.daily[day]?.achievedAt ?? new Date().toISOString(),
        },
      },
    }));
    setGoalBanner(
      `目標達成！${DIFFICULTY_LABEL[settings.difficulty]}（${settings.targetLines}ライン）`,
    );
  }, [targetMet, settings.targetLines, settings.difficulty, goalAchievements]);

  useEffect(() => {
    if (!goalBanner) return;
    const timer = window.setTimeout(() => setGoalBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [goalBanner]);

  function remainingFor(p: HabitPeriod): number {
    const shown = visibleStamps(
      stampsByPeriod[p],
      settings.freeSpace,
      p,
      settings.weekStart,
      boardSize,
    );
    let rem = remainingCells(shown, totalCells);
    if (p === "daily") {
      for (const i of todaySkips) {
        if (!(i in shown)) rem = Math.max(0, rem - 1);
      }
    }
    return rem;
  }

  function toggleDailyCell(i: number) {
    const dayKey = todayKey();
    const cell = habitsByPeriod.daily[i];
    if (!cell || cell.frozen) return;
    if (todaySkipSet.has(i)) return;
    pushUndo();
    const { nextOn, nextTimes } = nextStampPress(cell, i in stampsByPeriod.daily);
    const nextStamps = setStampAt(stampsByPeriod, "daily", i, nextOn, dayKey);
    const shown = visibleStamps(
      nextStamps.daily,
      settings.freeSpace,
      "daily",
      settings.weekStart,
      boardSize,
    );
    const lines = completedLines(shown, boardSize).length;
    const prevLines = completedLines(dailyShown, boardSize).length;

    setHabitsByPeriod((prev) => setCellTimes(prev, "daily", i, nextTimes));
    setStampsByPeriod(() => nextStamps);
    if (
      nextOn &&
      settings.targetLines > 0 &&
      prevLines < settings.targetLines &&
      lines >= settings.targetLines
    ) {
      setPeriodGoalAchievements((prev) => ({
        ...prev,
        daily: {
          ...prev.daily,
          [dayKey]: {
            targetLines: settings.targetLines,
            difficulty: settings.difficulty,
            achievedAt: new Date().toISOString(),
          },
        },
      }));
    }
    setPeriodLog((prev) =>
      patchPeriodLog(
        prev,
        dayKey,
        { period: "daily", index: i, label: cell.label },
        nextOn,
      ),
    );

    if (nextOn) {
      if (lines > prevLines) {
        setLifetimeBingoLines((n) => n + (lines - prevLines));
        feedbackBingo(settings.feedbackSound, settings.feedbackHaptic);
      } else {
        feedbackStamp(settings.feedbackSound, settings.feedbackHaptic);
      }
    }
    setDailyLog((prev) =>
      patchDailyLog(prev, dayKey, i, nextOn, false, boardSize),
    );
  }

  function fireReminders() {
    const today = todayKey();
    for (const p of PERIODS) {
      if (p === "daily") continue; // handled by slots
      const pref = settings.reminders[p];
      if (!isReminderDue(p, pref)) continue;
      const sentKey = `${p}:${today}`;
      if (lastReminderSent[p] === sentKey) continue;
      const remaining = remainingFor(p);
      if (remaining <= 0) continue;
      sendReminderNotification(p, remaining);
      setReminderBanner(reminderBody(p, remaining));
      setLastReminderSent((prev) => ({ ...prev, [p]: sentKey }));
    }
    if (settings.reminders.daily.enabled) {
      for (const slotId of REMINDER_SLOTS) {
        const slot = settings.dailySlots[slotId];
        if (!isSlotDue(slot)) continue;
        const sentKey = `${slotId}:${today}`;
        if (lastReminderSent[slotId] === sentKey) continue;
        const remaining = remainingFor("daily");
        if (remaining <= 0) continue;
        sendSlotNotification(slotId, remaining);
        setReminderBanner(slotReminderBody(slotId, remaining));
        setLastReminderSent((prev) => ({ ...prev, [slotId]: sentKey }));
      }
    }
  }

  useEffect(() => {
    fireReminders();
    const timers: number[] = [];
    for (const p of PERIODS) {
      if (p === "daily") continue;
      const ms = msUntilReminder(p, settings.reminders[p]);
      if (ms == null) continue;
      timers.push(window.setTimeout(fireReminders, Math.min(ms + 250, 86_400_000)));
    }
    if (settings.reminders.daily.enabled) {
      for (const slotId of REMINDER_SLOTS) {
        const ms = msUntilSlot(settings.dailySlots[slotId]);
        if (ms == null) continue;
        timers.push(window.setTimeout(fireReminders, Math.min(ms + 250, 86_400_000)));
      }
    }
    const onVis = () => {
      if (document.visibilityState === "visible") fireReminders();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [settings.reminders, settings.dailySlots, stampsByPeriod, lastReminderSent]);

  function removeDayStamp(day: string, idx: number) {
    pushUndo();
    setDailyLog((prev) => {
      const next = { ...prev };
      const list = (next[day] ?? []).filter((i) => i !== idx);
      if (list.length === 0) delete next[day];
      else next[day] = list;
      return next;
    });
    setPeriodLog((prev) =>
      patchPeriodLog(prev, day, { period: "daily", index: idx, label: "" }, false),
    );
    if (day === todayKey()) {
      setStampsByPeriod((prev) => {
        const daily = { ...prev.daily };
        delete daily[idx];
        return { ...prev, daily };
      });
    }
  }

  function saveTemplate(name: string, cells: HabitCell[]) {
    setUserTemplates((prev) => upsertUserTemplate(prev, name, cells));
  }

  function manualReset(p: HabitPeriod) {
    if (!window.confirm(`${p === "daily" ? "デイリー" : p === "weekly" ? "ウィークリー" : "マンスリー"}の盤をリセットしますか？`)) {
      return;
    }
    pushUndo();
    const key = periodKeys[p] || periodKey(p, new Date(), settings.weekStart);
    const archive: BoardArchive = {
      id: `${p}-${key}-${Date.now()}`,
      period: p,
      key,
      stamps: { ...stampsByPeriod[p] },
      habits: habitsByPeriod[p].map((h) => ({ ...h })),
      savedAt: new Date().toISOString(),
      size: settings.size,
    };
    setBoardHistory((prev) => [archive, ...prev].slice(0, MAX_BOARD_HISTORY));
    const nowKey = periodKey(p, new Date(), settings.weekStart);
    const fi = freeIndexFor(settings.size);
    setStampsByPeriod((prev) => ({
      ...prev,
      [p]: settings.freeSpace && fi != null ? { [fi]: todayKey() } : {},
    }));
    setHabitsByPeriod((prev) => ({
      ...prev,
      [p]: prev[p].map((h) => ({ ...h, times: 0 })),
    }));
    setPeriodKeys((prev) => ({ ...prev, [p]: nowKey }));
    setResetPeriod(p);
  }

  function restoreArchive(item: BoardArchive) {
    const p = item.period;
    const size = item.size ?? settings.size;
    pushUndo();
    const key = periodKeys[p] || periodKey(p, new Date(), settings.weekStart);
    const current: BoardArchive = {
      id: `${p}-${key}-${Date.now()}`,
      period: p,
      key,
      stamps: { ...stampsByPeriod[p] },
      habits: habitsByPeriod[p].map((h) => ({ ...h })),
      savedAt: new Date().toISOString(),
      size: settings.size,
    };
    setBoardHistory((prev) =>
      [current, ...prev.filter((h) => h.id !== item.id)].slice(0, MAX_BOARD_HISTORY),
    );

    if (size !== settings.size) {
      const nextHabits = resizeHabitsByPeriod(habitsByPeriod, size);
      nextHabits[p] = padCells(
        item.habits.map((h) => ({ ...h })),
        size,
      );
      setHabitsByPeriod(nextHabits);
      setStampsByPeriod(
        resizeStampsByPeriod(
          { ...stampsByPeriod, [p]: { ...item.stamps } },
          size,
          settings.freeSpace,
          todayKey(),
        ),
      );
      setSettings((prev) => ({ ...prev, size, difficulty: "custom" }));
    } else {
      setHabitsByPeriod((prev) => ({
        ...prev,
        [p]: padCells(
          item.habits.map((h) => ({ ...h })),
          size,
        ),
      }));
      setStampsByPeriod((prev) => ({
        ...prev,
        [p]: { ...item.stamps },
      }));
    }
    setPeriod(p);
    setScreen("home");
    window.alert("過去の盤を復元しました");
  }

  function toggleRestDay(day: string) {
    setSettings((prev) => {
      const has = prev.restDays.includes(day);
      return {
        ...prev,
        restDays: has ? prev.restDays.filter((d) => d !== day) : [...prev.restDays, day],
      };
    });
  }

  async function importFromFile(file: File) {
    const text = await readFileAsText(file);
    const parsed = JSON.parse(text) as { data?: unknown };
    const payload = parsed.data ?? parsed;
    if (!window.confirm("バックアップで現在のデータを上書きします。よろしいですか？")) return;
    // RootStore or single profile AppPersist
    try {
      const asRoot = coerceRoot(payload, DEFAULT_HABITS);
      if (
        (payload as RootStore).version === 2 ||
        (payload as { profiles?: unknown }).profiles
      ) {
        applyRoot(asRoot);
        saveRoot(asRoot);
        return;
      }
    } catch {
      // fall through
    }
    const next = parseImportJson(text);
    applyActiveData(next);
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfileId ? { ...p, data: next } : p)),
    );
  }

  function switchProfile(id: string) {
    if (id === activeProfileId) return;
    const target = profiles.find((p) => p.id === id);
    if (!target) return;
    const syncedProfiles = profiles.map((p) =>
      p.id === activeProfileId ? { ...p, data: persist } : p,
    );
    setProfiles(syncedProfiles);
    setActiveProfileId(id);
    applyActiveData(target.data);
  }

  function createProfile(name: string) {
    const trimmed = name.trim();
    if (!trimmed) {
      window.alert("名前を入力してください");
      return;
    }
    if (profiles.length >= MAX_PROFILES) {
      window.alert(`プロファイルは最大${MAX_PROFILES}件までです`);
      return;
    }
    const id = newProfileId();
    const record: ProfileRecord = {
      id,
      name: trimmed,
      data: createEmptyPersist(DEFAULT_HABITS, { onboardingDone: true }),
    };
    const synced = profiles.map((p) =>
      p.id === activeProfileId ? { ...p, data: persist } : p,
    );
    setProfiles([...synced, record]);
    setActiveProfileId(id);
    applyActiveData(record.data);
  }

  function renameProfile(id: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, name: trimmed } : p)));
  }

  function deleteProfile(id: string) {
    if (profiles.length <= 1) {
      window.alert("最後のプロファイルは削除できません");
      return;
    }
    if (!window.confirm("このプロファイルのデータを削除しますか？")) return;
    const flushed = profiles.map((p) =>
      p.id === activeProfileId ? { ...p, data: persist } : p,
    );
    const remaining = flushed.filter((p) => p.id !== id);
    const nextActive = id === activeProfileId ? remaining[0].id : activeProfileId;
    setProfiles(remaining);
    if (nextActive !== activeProfileId) {
      setActiveProfileId(nextActive);
      applyActiveData(remaining.find((p) => p.id === nextActive)!.data);
    }
  }

  function toggleSkipToday(index: number) {
    const today = todayKey();
    if (freeIdx != null && settings.freeSpace && index === freeIdx) return;
    const cell = habitsByPeriod.daily[index];
    if (!cell || cell.frozen) return;
    pushUndo();
    setDailySkips((prev) => {
      const cur = new Set(prev[today] ?? []);
      if (cur.has(index)) cur.delete(index);
      else cur.add(index);
      const next = { ...prev };
      if (cur.size === 0) delete next[today];
      else next[today] = [...cur].sort((a, b) => a - b);
      return next;
    });
    // skip にしたらスタンプは外す
    setStampsByPeriod((prev) => {
      if (!(index in prev.daily)) return prev;
      const daily = { ...prev.daily };
      delete daily[index];
      return { ...prev, daily };
    });
    setDailyLog((prev) => {
      const list = (prev[today] ?? []).filter((i) => i !== index);
      const next = { ...prev };
      if (list.length === 0) delete next[today];
      else next[today] = list;
      return next;
    });
    setPeriodLog((prev) =>
      patchPeriodLog(prev, today, { period: "daily", index, label: "" }, false),
    );
  }

  function setDifficulty(id: DifficultyId) {
    let next: Settings;
    if (id === "custom") {
      next = { ...settings, difficulty: "custom" };
    } else {
      next = applyDifficultyPreset(settings, id);
    }
    setSettings(next);
    if (
      id !== settings.difficulty &&
      next.targetLines > 0 &&
      dailyLines >= next.targetLines
    ) {
      const day = todayKey();
      setGoalAchievements((prev) => ({
        ...prev,
        [day]: {
          targetLines: next.targetLines,
          difficulty: next.difficulty,
          achievedAt: prev[day]?.achievedAt ?? new Date().toISOString(),
        },
      }));
      setPeriodGoalAchievements((prev) => ({
        ...prev,
        daily: {
          ...prev.daily,
          [day]: {
            targetLines: next.targetLines,
            difficulty: next.difficulty,
            achievedAt: prev.daily[day]?.achievedAt ?? new Date().toISOString(),
          },
        },
      }));
      setGoalBanner(
        `難易度変更後の目標（${next.targetLines}ライン）を達成しています`,
      );
    }
  }

  function patchSettings(next: Settings) {
    const withDiff =
      next.freeSpace !== settings.freeSpace || next.targetLines !== settings.targetLines
        ? { ...next, difficulty: inferDifficulty(next) }
        : next;
    setSettings(withDiff);
  }

  function completeOnboarding(opts: { size: BoardSize; templateName: string | null }) {
    let habits = habitsByPeriod;
    if (opts.templateName && TEMPLATES[opts.templateName]) {
      const tpl = TEMPLATES[opts.templateName];
      habits = {
        daily: cellsFromPool(tpl.daily, opts.size),
        weekly: cellsFromPool(tpl.weekly, opts.size),
        monthly: cellsFromPool(tpl.monthly, opts.size),
      };
      setHabitsByPeriod(habits);
    } else if (opts.size !== settings.size) {
      const resized = resizeHabitsByPeriod(habitsByPeriod, opts.size);
      habits = {
        daily: fillEmptyFromPool(resized.daily, DEFAULT_HABIT_POOLS.daily, opts.size),
        weekly: fillEmptyFromPool(resized.weekly, DEFAULT_HABIT_POOLS.weekly, opts.size),
        monthly: fillEmptyFromPool(resized.monthly, DEFAULT_HABIT_POOLS.monthly, opts.size),
      };
      setHabitsByPeriod(habits);
    }
    const dateKey = todayKey();
    setStampsByPeriod((prev) =>
      resizeStampsByPeriod(prev, opts.size, settings.freeSpace, dateKey),
    );
    setSettings((prev) => ({
      ...prev,
      size: opts.size,
      onboardingDone: true,
    }));
    setScreen("home");
  }

    function setBoardSize(next: BoardSize) {
    if (next === settings.size) return;
    if (
      !window.confirm(
        `盤を ${next}×${next} に変更します。マス数が変わるため、はみ出すスタンプは消えます。よろしいですか？`,
      )
    ) {
      return;
    }
    pushUndo();
    const dateKey = todayKey();
    setHabitsByPeriod((prev) => {
      const resized = resizeHabitsByPeriod(prev, next);
      return {
        daily: fillEmptyFromPool(resized.daily, DEFAULT_HABIT_POOLS.daily, next),
        weekly: fillEmptyFromPool(resized.weekly, DEFAULT_HABIT_POOLS.weekly, next),
        monthly: fillEmptyFromPool(resized.monthly, DEFAULT_HABIT_POOLS.monthly, next),
      };
    });
    setStampsByPeriod((prev) =>
      resizeStampsByPeriod(prev, next, settings.freeSpace, dateKey),
    );
    setSettings((prev) => ({ ...prev, size: next }));
  }

    function clearAllLocalData() {
    if (
      !window.confirm(
        "端末上の全プロファイル・ビンゴ・カレンダーを消去します。よろしいですか？",
      )
    ) {
      return;
    }
    if (sync.user) sync.suppressNextPush();
    const fresh = createDefaultRoot(DEFAULT_HABITS);
    clearLocalStorage();
    applyRoot(fresh);
    saveRoot(fresh);
    window.alert(
      sync.user
        ? "端末のデータを消去しました（クラウドは残っています。再同期で復元されます）"
        : "端末のデータを消去しました",
    );
  }

  async function wipeAllData() {
    if (
      !window.confirm(
        "端末とクラウド（ログイン中）のデータをすべて消去します。アカウント自体は残ります。よろしいですか？",
      )
    ) {
      return;
    }
    try {
      if (sync.user) await sync.wipeCloudOnly();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "クラウド削除に失敗しました");
      return;
    }
    const fresh = createDefaultRoot(DEFAULT_HABITS);
    clearLocalStorage();
    applyRoot(fresh);
    saveRoot(fresh);
    window.alert("データを消去しました");
  }

  async function deleteAccount() {
    if (!sync.user) {
      window.alert("ログインしていません");
      return;
    }
    if (
      !window.confirm(
        "Googleアカウント連携を解除し、クラウド上の同期データを削除します。端末データも初期化します。よろしいですか？",
      )
    ) {
      return;
    }
    try {
      await sync.deleteAccount();
      const fresh = createDefaultRoot(DEFAULT_HABITS);
      clearLocalStorage();
      applyRoot(fresh);
      saveRoot(fresh);
      window.alert("アカウント連携を削除し、データを初期化しました");
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  useEffect(() => {
    const newly = evaluateAchievements({
      streak,
      lifetimeBingoLines,
      hasAnyStamp: Object.keys(dailyLog).length > 0,
      perfectDay: isPerfectDay(
        habitsByPeriod.daily,
        dailyShown,
        todaySkips,
        settings.freeSpace,
        boardSize,
      ),
      stampedCategories: collectStampedCategories(habitsByPeriod.daily, dailyLog),
      unlocked: achievements,
    });
    if (newly.length === 0) return;
    setAchievements((prev) => unlockAchievements(prev, newly));
    setNewAchievement(newly[0]);
  }, [
    streak,
    lifetimeBingoLines,
    dailyLog,
    dailyShown,
    todaySkips,
    habitsByPeriod.daily,
    settings.freeSpace,
    boardSize,
    achievements,
  ]);

  return {
    isTodayView,
    screen,
    setScreen,
    period,
    setPeriod,
    habitsByPeriod,
    setHabitsByPeriod,
    stampsByPeriod,
    setStampsByPeriod,
    dailyLog,
    setDailyLog,
    periodLog,
    setPeriodLog,
    goalAchievements,
    goalBanner,
    periodGoalAchievements,
    setPeriodGoalAchievements,
    settings,
    setSettings: patchSettings,
    setDifficulty,
    setBoardSize,
    completeOnboarding,
    dailySkips,
    todaySkips,
    toggleSkipToday,
    achievements,
    newAchievement,
    dismissAchievement: () => setNewAchievement(null),
    lifetimeBingoLines,
    recordBingoLines: (gained: number) => {
      if (gained > 0) setLifetimeBingoLines((n) => n + gained);
    },
    dailyEffectiveDone,
    boardHistory,
    userTemplates,
    selectedDay,
    setSelectedDay,
    celeb,
    setCeleb,
    resetPeriod,
    setResetPeriod,
    reminderBanner,
    streak,
    summary,
    sync,
    online,
    statusLabel: syncStatusLabel(
      sync.configured,
      sync.status,
      Boolean(sync.user),
      online,
    ),
    toggleDailyCell,
    removeDayStamp,
    saveTemplate,
    deleteTemplate: (id: string) => setUserTemplates((prev) => prev.filter((t) => t.id !== id)),
    pushUndo,
    undo,
    canUndo: undoStack.length > 0,
    manualReset,
    restoreArchive,
    toggleRestDay,
    isRestToday,
    dailyLines,
    dailyDone,
    weekDone,
    monthLines,
    targetMet,
    dayStats,
    weekStats,
    persist,
    profiles,
    activeProfileId,
    activeProfileName: profiles.find((p) => p.id === activeProfileId)?.name ?? "メイン",
    switchProfile,
    createProfile,
    renameProfile,
    deleteProfile,
    clearAllLocalData,
    wipeAllData,
    deleteAccount,
    exportData: () => exportCurrentState(root),
    importFromFile,
    feedbackStamp: () => feedbackStamp(settings.feedbackSound, settings.feedbackHaptic),
    feedbackReach: () => feedbackReach(settings.feedbackSound, settings.feedbackHaptic),
    feedbackBingo: () => feedbackBingo(settings.feedbackSound, settings.feedbackHaptic),
  };
}
