import type { AppPersist, RootStore } from "./storage";
import {
  loadState,
  mergeSettings,
  normalizeBoardHistory,
  normalizeGoalAchievements,
  normalizeHabits,
  normalizePeriodGoalAchievements,
  normalizePeriodLog,
  normalizeUserTemplates,
  saveState,
} from "./storage";
import { emptyPeriodKeys } from "@habit-bingo/utils";
import { EMPTY_STAMPS } from "./storage";

const EXPORT_VERSION = 2;

export type ExportPayload = {
  version: number;
  exportedAt: string;
  data: AppPersist | RootStore;
};

export function buildExportPayload(state: AppPersist | RootStore): ExportPayload {
  return {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportJson(raw: string): AppPersist {
  const parsed = JSON.parse(raw) as Partial<ExportPayload> & Partial<AppPersist>;
  const data = (parsed.data ?? parsed) as Partial<AppPersist>;
  if (!data.habitsByPeriod || !data.stampsByPeriod) {
    throw new Error("無効なバックアップ形式です");
  }
  const settings = mergeSettings(data.settings);
  return {
    habitsByPeriod: normalizeHabits(data.habitsByPeriod, settings.size),
    stampsByPeriod: data.stampsByPeriod,
    periodKeys: data.periodKeys ?? emptyPeriodKeys(),
    dailyLog: data.dailyLog ?? {},
    periodLog: normalizePeriodLog(data.periodLog),
    goalAchievements: normalizeGoalAchievements(data.goalAchievements),
    periodGoalAchievements: normalizePeriodGoalAchievements(data.periodGoalAchievements),
    settings,
    lastReminderSent: data.lastReminderSent ?? {},
    boardHistory: normalizeBoardHistory(data.boardHistory),
    userTemplates: normalizeUserTemplates(data.userTemplates),
    dailySkips: data.dailySkips ?? {},
    achievements: data.achievements ?? {},
    lifetimeBingoLines: Math.max(0, Number(data.lifetimeBingoLines) || 0),
    updatedAt: Date.now(),
  };
}

export function exportCurrentState(state: AppPersist | RootStore): void {
  const stamp = new Date().toISOString().slice(0, 10);
  downloadJson(`habit-bingo-${stamp}.json`, buildExportPayload(state));
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("ファイルの読み込みに失敗しました"));
    reader.readAsText(file);
  });
}

/** Keep localStorage in sync after import */
export function importAndSave(state: AppPersist): void {
  saveState(state);
}

export function peekLocalOrEmpty(): AppPersist | null {
  return loadState();
}

export { EMPTY_STAMPS };
