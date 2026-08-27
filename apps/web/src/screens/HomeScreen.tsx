import { useEffect, useRef, useState } from "react";
import type { AchievementId, BoardSize, HabitPeriod, WeekStart } from "@habit-bingo/types";
import { ACHIEVEMENT_LABEL, freeIndexFor } from "@habit-bingo/types";
import { completedLines, fmtMonthJp, periodKey, reachLines } from "@habit-bingo/utils";
import { sendReachNotification } from "../lib/reminders";
import { visibleStamps } from "../lib/bingo";
import { nextStampPress, patchDailyLog, setCellTimes, setStampAt, todayKey } from "../lib/cellToggle";
import type { HabitsByPeriod, StampsByPeriod } from "../lib/storage";
import { ANIMATION_MS } from "../constants";
import { BingoPanel } from "../components/BingoPanel";
import { CompactCalendar } from "../components/CompactCalendar";
import { IconGear } from "../components/Icons";
import { BingoCelebration } from "../components/BingoCelebration";
import { PeriodResetOverlay } from "./PeriodResetOverlay";

export function HomeScreen({
  habitsByPeriod,
  setHabitsByPeriod,
  stampsByPeriod,
  setStampsByPeriod,
  dailyLog,
  setDailyLog,
  period,
  setPeriod,
  onGear,
  onEdit,
  onHistory,
  onStats,
  onWeekly,
  onDaySelect,
  selectedDay,
  celeb,
  setCeleb,
  streak,
  summary,
  reminderBanner,
  resetPeriod,
  onDismissReset,
  freeSpace,
  boardSize,
  reachNotify,
  weekStart,
  restDays,
  pushUndo,
  onUndo,
  canUndo,
  onManualReset,
  online,
  dailyLines,
  dailyDone,
  weekDone,
  monthLines,
  targetLines,
  targetMet,
  isRestToday,
  onToggleRestToday,
  onFeedbackStamp,
  onFeedbackReach,
  onFeedbackBingo,
  todaySkips = [],
  onToggleSkip,
  achievements = {},
  newAchievement = null,
  onDismissAchievement,
  onBingoLines,
  dailyEffectiveDone,
  totalCells,
  onShareBoard,
  onShareBingo,
}: {
  habitsByPeriod: HabitsByPeriod;
  setHabitsByPeriod: React.Dispatch<React.SetStateAction<HabitsByPeriod>>;
  stampsByPeriod: StampsByPeriod;
  setStampsByPeriod: React.Dispatch<React.SetStateAction<StampsByPeriod>>;
  dailyLog: Record<string, number[]>;
  setDailyLog: React.Dispatch<React.SetStateAction<Record<string, number[]>>>;
  period: HabitPeriod;
  setPeriod: (p: HabitPeriod) => void;
  onGear: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onStats: () => void;
  onWeekly?: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  celeb: { line: number[]; count: number } | null;
  setCeleb: (v: { line: number[]; count: number } | null) => void;
  streak: number;
  summary: string;
  reminderBanner: string | null;
  resetPeriod: HabitPeriod | null;
  onDismissReset: () => void;
  freeSpace: boolean;
  boardSize: BoardSize;
  reachNotify: boolean;
  weekStart: WeekStart;
  restDays: string[];
  pushUndo: () => void;
  onUndo: () => void;
  canUndo: boolean;
  onManualReset: () => void;
  online: boolean;
  dailyLines: number;
  dailyDone: number;
  weekDone: number;
  monthLines: number;
  targetLines: number;
  targetMet: boolean | null;
  isRestToday: boolean;
  onToggleRestToday: () => void;
  onFeedbackStamp: () => void;
  onFeedbackReach: () => void;
  onFeedbackBingo: () => void;
  todaySkips?: number[];
  onToggleSkip?: (index: number) => void;
  achievements?: Partial<Record<AchievementId, string>>;
  newAchievement?: AchievementId | null;
  onDismissAchievement?: () => void;
  onBingoLines?: (gained: number) => void;
  dailyEffectiveDone?: number;
  totalCells?: number;
  onShareBoard?: () => void;
  onShareBingo?: () => void;
}) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [animatingCell, setAnimatingCell] = useState<number | null>(null);
  const prevLinesRef = useRef(
    completedLines(
      visibleStamps(stampsByPeriod[period], freeSpace, period, weekStart, boardSize),
      boardSize,
    ).length,
  );
  const prevReachRef = useRef(
    reachLines(
      visibleStamps(stampsByPeriod[period], freeSpace, period, weekStart, boardSize),
      boardSize,
    ).length,
  );

  useEffect(() => {
    const shown = visibleStamps(
      stampsByPeriod[period],
      freeSpace,
      period,
      weekStart,
      boardSize,
    );
    prevLinesRef.current = completedLines(shown, boardSize).length;
    prevReachRef.current = reachLines(shown, boardSize).length;
  }, [period, stampsByPeriod, freeSpace, weekStart, boardSize]);

  const now = new Date();

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else setMonth((m) => m + 1);
  }

  function handleToggle(i: number) {
    const fi = freeIndexFor(boardSize);
    if (fi != null && freeSpace && i === fi) return;
    const cell = habitsByPeriod[period][i];
    if (!cell || cell.frozen) return;
    if (period === "daily" && todaySkips.includes(i)) return;
    pushUndo();
    const { nextOn, nextTimes } = nextStampPress(cell, i in stampsByPeriod[period]);

    const stampKey = periodKey(period, new Date(), weekStart);
    const nextStamps = setStampAt(stampsByPeriod, period, i, nextOn, stampKey);
    const shown = visibleStamps(nextStamps[period], freeSpace, period, weekStart, boardSize);
    const lines = completedLines(shown, boardSize);
    const prevLines = prevLinesRef.current;
    const reaches = reachLines(shown, boardSize);
    const prevReach = prevReachRef.current;

    setHabitsByPeriod((prev) => setCellTimes(prev, period, i, nextTimes));

    setStampsByPeriod(() => {
      if (nextOn) {
        setAnimatingCell(i);
        setTimeout(() => setAnimatingCell(null), ANIMATION_MS);
      }
      if (lines.length > prevLines) {
        const gained = lines.length - prevLines;
        const newLine = lines[prevLines] ?? lines[0];
        setCeleb({ line: newLine, count: lines.length });
        onBingoLines?.(gained);
      }
      prevLinesRef.current = lines.length;
      prevReachRef.current = reaches.length;
      return nextStamps;
    });

    if (nextOn) {
      if (lines.length > prevLines) onFeedbackBingo();
      else onFeedbackStamp();
    }
    if (reachNotify && reaches.length > prevReach && lines.length === prevLines) {
      sendReachNotification(period, reaches.length);
      onFeedbackReach();
    }

    if (period === "daily") {
      setDailyLog((prev) => patchDailyLog(prev, todayKey(), i, nextOn, freeSpace, boardSize));
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
      <div
        style={{
          height: 50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          background: "rgba(255,255,255,0.95)",
          borderBottom: "1px solid #c5ddd0",
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 800, color: "#253028", minWidth: 72 }}>
          {fmtMonthJp(now.getFullYear(), now.getMonth())}
        </div>
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              background: "linear-gradient(140deg, #6aaa8a, #3c7259)",
              borderRadius: 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <rect x="1" y="1" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="7" y="1" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="1" y="7" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="7" y="7" width="4" height="4" rx="1" fill="#e8714a" />
            </svg>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#7a9182" }}>習慣ビンゴ</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="取り消す"
            style={{
              background: "none",
              border: "none",
              cursor: canUndo ? "pointer" : "default",
              padding: "6px 8px",
              fontSize: 11,
              fontWeight: 800,
              color: canUndo ? "#4e8f70" : "#c5ddd0",
              fontFamily: "inherit",
            }}
          >
            戻す
          </button>
          <button
            type="button"
            onClick={onGear}
            aria-label="設定"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex" }}
          >
            <IconGear />
          </button>
        </div>
      </div>

      {!online && (
        <div
          style={{
            padding: "6px 14px",
            background: "#fff8e8",
            borderBottom: "1px solid #f0e0b8",
            fontSize: 11,
            fontWeight: 700,
            color: "#a67a32",
            flexShrink: 0,
          }}
        >
          オフライン — 変更は端末にだけ保存されます
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px",
          background: "rgba(255,255,255,0.88)",
          borderBottom: "1px solid #e4efe8",
          flexShrink: 0,
          fontSize: 12,
          fontWeight: 700,
          color: "#3d5046",
        }}
      >
        <span style={{ color: streak > 0 ? "#e8714a" : "#7a9182" }}>
          {streak > 0 ? `${streak}日連続` : "連続記録なし"}
        </span>
        <span style={{ color: "#c5ddd0" }}>·</span>
        <span style={{ flex: 1 }}>{summary}</span>
        {isRestToday && (
          <span style={{ fontSize: 10, color: "#a67a32", background: "#fbf6ee", padding: "2px 7px", borderRadius: 99 }}>
            お休み
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: 6,
          padding: "8px 12px",
          flexShrink: 0,
          overflowX: "auto",
        }}
      >
        <Badge
          label="今日"
          value={`${dailyEffectiveDone ?? dailyDone}/${totalCells ?? 9}`}
        />
        <Badge
          label="ライン"
          value={
            targetLines > 0
              ? `${dailyLines}/${targetLines}${targetMet ? " ✓" : ""}`
              : `${dailyLines}`
          }
          accent={targetMet === true}
        />
        <Badge label="週" value={`${weekDone}/${totalCells ?? 9}`} />
        <Badge label="月ビンゴ" value={`${monthLines}`} />
        {Object.keys(achievements).length > 0 && (
          <Badge label="称号" value={`${Object.keys(achievements).length}`} accent />
        )}
        <button
          type="button"
          onClick={onStats}
          style={{
            border: "1px solid #c5ddd0",
            background: "white",
            borderRadius: 99,
            padding: "4px 10px",
            fontSize: 10,
            fontWeight: 800,
            color: "#4e8f70",
            cursor: "pointer",
            fontFamily: "inherit",
            whiteSpace: "nowrap",
          }}
        >
          統計
        </button>
        {onWeekly && (
          <button
            type="button"
            onClick={onWeekly}
            style={{
              border: "1px solid #c5ddd0",
              background: "white",
              borderRadius: 99,
              padding: "4px 10px",
              fontSize: 10,
              fontWeight: 800,
              color: "#4e8f70",
              cursor: "pointer",
              fontFamily: "inherit",
              whiteSpace: "nowrap",
            }}
          >
            週次
          </button>
        )}
        <button
          type="button"
          onClick={onToggleRestToday}
          style={{
            border: "1px solid #e4d0a8",
            background: isRestToday ? "#fbf6ee" : "white",
            borderRadius: 99,
            padding: "4px 10px",
            fontSize: 10,
            fontWeight: 800,
            color: "#a67a32",
            cursor: "pointer",
            fontFamily: "inherit",
            whiteSpace: "nowrap",
          }}
        >
          {isRestToday ? "お休み解除" : "今日お休み"}
        </button>
        <button
          type="button"
          onClick={onManualReset}
          style={{
            border: "1px solid #f0cfc4",
            background: "white",
            borderRadius: 99,
            padding: "4px 10px",
            fontSize: 10,
            fontWeight: 800,
            color: "#c85834",
            cursor: "pointer",
            fontFamily: "inherit",
            whiteSpace: "nowrap",
          }}
        >
          盤リセット
        </button>
      </div>

      {reminderBanner && (
        <div
          style={{
            margin: "0 12px 8px",
            padding: "8px 12px",
            borderRadius: 10,
            background: "#fff4ef",
            border: "1px solid #f5c7b6",
            color: "#c85834",
            fontSize: 12,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {reminderBanner}
        </div>
      )}

      <div style={{ flex: "1 1 50%", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <CompactCalendar
          year={year}
          month={month}
          onPrev={prevMonth}
          onNext={nextMonth}
          onDaySelect={onDaySelect}
          selectedDay={selectedDay}
          dailyLog={dailyLog}
          weekStart={weekStart}
          restDays={restDays}
          habits={habitsByPeriod.daily}
        />
      </div>

      <div style={{ flex: "1 1 50%", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <BingoPanel
          period={period}
          onPeriodChange={setPeriod}
          habits={habitsByPeriod[period]}
          stamps={stampsByPeriod[period]}
          onToggleStamp={handleToggle}
          onEdit={onEdit}
          onHistory={onHistory}
          onShare={onShareBoard}
          animatingCell={animatingCell}
          freeSpace={freeSpace}
          weekStart={weekStart}
          boardSize={boardSize}
          skippedIndices={period === "daily" ? todaySkips : []}
          onToggleSkip={onToggleSkip}
          showSkip={period === "daily" && Boolean(onToggleSkip)}
        />
      </div>

      {newAchievement && onDismissAchievement && (
        <div
          onClick={onDismissAchievement}
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: "calc(16px + var(--app-pad-bottom))",
            zIndex: 80,
            background: "rgba(37,48,40,0.92)",
            color: "white",
            borderRadius: 14,
            padding: "12px 16px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
          }}
        >
          称号ゲット: {ACHIEVEMENT_LABEL[newAchievement] ?? newAchievement}
          <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, marginTop: 4 }}>
            タップで閉じる
          </div>
        </div>
      )}

      {resetPeriod && (
        <PeriodResetOverlay period={resetPeriod} onDismiss={onDismissReset} />
      )}

      {celeb && (
        <BingoCelebration
          completedLine={celeb.line}
          stampedSet={new Set(
            Object.keys(
              visibleStamps(
                stampsByPeriod[period],
                freeSpace,
                period,
                weekStart,
                boardSize,
              ),
            ).map(Number),
          )}
          lineCount={celeb.count}
          boardSize={boardSize}
          onCalendar={() => setCeleb(null)}
          onDismiss={() => setCeleb(null)}
          onShare={onShareBingo}
        />
      )}
    </div>
  );
}

function Badge({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: 4,
        background: accent ? "#edf9f2" : "white",
        border: `1px solid ${accent ? "#8ec4a8" : "#e4efe8"}`,
        borderRadius: 99,
        padding: "4px 10px",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontSize: 9, fontWeight: 700, color: "#a8bfb4" }}>{label}</span>
      <span style={{ fontSize: 11, fontWeight: 800, color: accent ? "#3c7259" : "#253028" }}>
        {value}
      </span>
    </div>
  );
}
