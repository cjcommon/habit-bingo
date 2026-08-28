import { useEffect, useRef, useState, type CSSProperties } from "react";
import type {
  AchievementId,
  BoardSize,
  DifficultyId,
  HabitPeriod,
  WeekStart,
} from "@habit-bingo/types";
import { ACHIEVEMENT_LABEL } from "@habit-bingo/types";
import { completedLines, fmtMonthJp, isAllLinesComplete, newlyCompletedLines, reachLines } from "@habit-bingo/utils";
import { sendReachNotification } from "../lib/reminders";
import { visibleStamps } from "../lib/bingo";
import {
  nextStampPress,
  patchDailyLog,
  patchPeriodLog,
  setCellTimes,
  setStampAt,
  todayKey,
} from "../lib/cellToggle";
import type {
  CalendarStamp,
  GoalAchievement,
  HabitsByPeriod,
  PeriodGoalAchievements,
  StampsByPeriod,
} from "../lib/storage";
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
  periodLog,
  setPeriodLog,
  goalAchievements,
  goalBanner,
  periodGoalAchievements,
  setPeriodGoalAchievements,
  difficulty,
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
}: {
  habitsByPeriod: HabitsByPeriod;
  setHabitsByPeriod: React.Dispatch<React.SetStateAction<HabitsByPeriod>>;
  stampsByPeriod: StampsByPeriod;
  setStampsByPeriod: React.Dispatch<React.SetStateAction<StampsByPeriod>>;
  dailyLog: Record<string, number[]>;
  setDailyLog: React.Dispatch<React.SetStateAction<Record<string, number[]>>>;
  periodLog: Record<string, CalendarStamp[]>;
  setPeriodLog: React.Dispatch<React.SetStateAction<Record<string, CalendarStamp[]>>>;
  goalAchievements: Record<string, GoalAchievement>;
  goalBanner: string | null;
  periodGoalAchievements: PeriodGoalAchievements;
  setPeriodGoalAchievements: React.Dispatch<
    React.SetStateAction<PeriodGoalAchievements>
  >;
  difficulty: DifficultyId;
  period: HabitPeriod;
  setPeriod: (p: HabitPeriod) => void;
  onGear: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onStats: () => void;
  onWeekly?: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  celeb: { line: number[]; count: number; perfect?: boolean; allLines?: number[][] } | null;
  setCeleb: (v: { line: number[]; count: number; perfect?: boolean; allLines?: number[][] } | null) => void;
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
    const dayKey = todayKey();
    const cell = habitsByPeriod[period][i];
    if (!cell || cell.frozen) return;
    if (period === "daily" && todaySkips.includes(i)) return;
    pushUndo();
    const { nextOn, nextTimes } = nextStampPress(cell, i in stampsByPeriod[period]);

    const prevShown = visibleStamps(
      stampsByPeriod[period],
      freeSpace,
      period,
      weekStart,
      boardSize,
    );
    const nextStamps = setStampAt(stampsByPeriod, period, i, nextOn, dayKey);
    const shown = visibleStamps(nextStamps[period], freeSpace, period, weekStart, boardSize);
    const lines = completedLines(shown, boardSize);
    const prevLines = prevLinesRef.current;
    const reaches = reachLines(shown, boardSize);
    const prevReach = prevReachRef.current;
    const gainedLines = newlyCompletedLines(prevShown, shown, boardSize);

    setHabitsByPeriod((prev) => setCellTimes(prev, period, i, nextTimes));
    const goalTarget = period === "daily" ? targetLines : 1;
    if (nextOn && goalTarget > 0 && prevLines < goalTarget && lines.length >= goalTarget) {
      setPeriodGoalAchievements((prev) => ({
        ...prev,
        [period]: {
          ...prev[period],
          [dayKey]: {
            targetLines: goalTarget,
            difficulty,
            achievedAt: new Date().toISOString(),
          },
        },
      }));
    }
    setPeriodLog((prev) =>
      patchPeriodLog(
        prev,
        dayKey,
        { period, index: i, label: cell.label },
        nextOn,
      ),
    );

    setStampsByPeriod(() => {
      if (nextOn) {
        setAnimatingCell(i);
        setTimeout(() => setAnimatingCell(null), ANIMATION_MS);
      }
      if (gainedLines.length > 0) {
        const animatedLine = gainedLines.find((line) => line.includes(i)) ?? gainedLines[0];
        const perfect = isAllLinesComplete(shown, boardSize);
        setCeleb({
          line: animatedLine,
          count: lines.length,
          perfect,
          allLines: perfect ? lines : undefined,
        });
        onBingoLines?.(gainedLines.length);
      }
      prevLinesRef.current = lines.length;
      prevReachRef.current = reaches.length;
      return nextStamps;
    });

    if (nextOn) {
      if (gainedLines.length > 0) onFeedbackBingo();
      else onFeedbackStamp();
    }
    if (reachNotify && reaches.length > prevReach && lines.length === prevLines) {
      sendReachNotification(period, reaches.length);
      onFeedbackReach();
    }

    if (period === "daily") {
      setDailyLog((prev) => patchDailyLog(prev, dayKey, i, nextOn, freeSpace, boardSize));
    }
  }

  const denseBoard = boardSize >= 5;
  const pagePadX = denseBoard ? 6 : 14;
  const chromePadY = denseBoard ? 5 : 8;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
      <div
        style={{
          minHeight: `calc(${denseBoard ? 44 : 50}px + var(--app-safe-top))`,
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          padding: `calc(${denseBoard ? 4 : 6}px + var(--app-safe-top)) ${pagePadX}px 0`,
          background: "rgba(255,255,255,0.95)",
          borderBottom: "1px solid #c5ddd0",
          flexShrink: 0,
          gap: 8,
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 800,
            color: "#253028",
            justifySelf: "start",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {fmtMonthJp(now.getFullYear(), now.getMonth())}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            justifySelf: "center",
            flexShrink: 0,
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
          <span
            style={{
              fontSize: denseBoard ? 11 : 12,
              fontWeight: 700,
              color: "#7a9182",
              whiteSpace: "nowrap",
            }}
          >
            {denseBoard ? "" : "習慣ビンゴ"}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 2, justifySelf: "end", flexShrink: 0 }}>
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
            padding: `6px ${pagePadX}px`,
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
          flexWrap: "wrap",
          alignItems: "center",
          gap: denseBoard ? "2px 6px" : "4px 8px",
          padding: `${chromePadY}px ${pagePadX}px`,
          background: "rgba(255,255,255,0.88)",
          borderBottom: "1px solid #e4efe8",
          flexShrink: 0,
          fontSize: denseBoard ? 11 : 12,
          fontWeight: 700,
          color: "#3d5046",
        }}
      >
        <span style={{ color: streak > 0 ? "#e8714a" : "#7a9182", flexShrink: 0 }}>
          {streak > 0 ? `${streak}日連続` : "連続記録なし"}
        </span>
        <span style={{ color: "#c5ddd0", flexShrink: 0 }}>·</span>
        <span style={{ flex: "1 1 140px", minWidth: 0, lineHeight: 1.4 }}>{summary}</span>
        {isRestToday && (
          <span
            style={{
              fontSize: 10,
              color: "#a67a32",
              background: "#fbf6ee",
              padding: "2px 7px",
              borderRadius: 99,
              flexShrink: 0,
            }}
          >
            お休み
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: denseBoard ? 4 : 6,
          padding: `${chromePadY}px ${denseBoard ? 4 : 12}px`,
          flexShrink: 0,
        }}
      >
        <Badge
          label="今日"
          value={`${dailyEffectiveDone ?? dailyDone}/${totalCells ?? 9}`}
          dense={denseBoard}
        />
        <Badge
          label="ライン"
          value={
            targetLines > 0
              ? `${dailyLines}/${targetLines}${targetMet ? " ✓" : ""}`
              : `${dailyLines}`
          }
          accent={targetMet === true}
          dense={denseBoard}
        />
        <Badge label="週" value={`${weekDone}/${totalCells ?? 9}`} dense={denseBoard} />
        <Badge label="月ビンゴ" value={`${monthLines}`} dense={denseBoard} />
        {Object.keys(achievements).length > 0 && (
          <Badge label="称号" value={`${Object.keys(achievements).length}`} accent dense={denseBoard} />
        )}
        <button type="button" onClick={onStats} style={homePillBtn({ dense: denseBoard })}>
          統計
        </button>
        {onWeekly && (
          <button type="button" onClick={onWeekly} style={homePillBtn({ dense: denseBoard })}>
            週次
          </button>
        )}
        <button
          type="button"
          onClick={onToggleRestToday}
          style={homePillBtn({
            dense: denseBoard,
            border: "1px solid #e4d0a8",
            background: isRestToday ? "#fbf6ee" : "white",
            color: "#a67a32",
          })}
        >
          {isRestToday ? "お休み解除" : "今日お休み"}
        </button>
        <button
          type="button"
          onClick={onManualReset}
          style={homePillBtn({
            dense: denseBoard,
            border: "1px solid #f0cfc4",
            color: "#c85834",
          })}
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

      {goalBanner && (
        <div
          style={{
            margin: "0 12px 8px",
            padding: "8px 12px",
            borderRadius: 10,
            background: "#fff8e8",
            border: "1px solid #f0d39b",
            color: "#a67a32",
            fontSize: 12,
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          🎯 {goalBanner}
        </div>
      )}

      <div
        style={{
          flex: denseBoard ? "1.45 1 62%" : "1 1 50%",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <BingoPanel
          period={period}
          onPeriodChange={setPeriod}
          habits={habitsByPeriod[period]}
          stamps={stampsByPeriod[period]}
          onToggleStamp={handleToggle}
          onEdit={onEdit}
          onHistory={onHistory}
          animatingCell={animatingCell}
          freeSpace={freeSpace}
          weekStart={weekStart}
          boardSize={boardSize}
          skippedIndices={period === "daily" ? todaySkips : []}
          onToggleSkip={onToggleSkip}
          showSkip={period === "daily" && Boolean(onToggleSkip)}
        />
      </div>

      <div
        style={{
          flex: denseBoard ? "1 1 38%" : "1 1 50%",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <CompactCalendar
          year={year}
          month={month}
          onPrev={prevMonth}
          onNext={nextMonth}
          onDaySelect={onDaySelect}
          selectedDay={selectedDay}
          dailyLog={dailyLog}
          periodLog={periodLog}
          periodGoalAchievements={periodGoalAchievements}
          goalAchievements={goalAchievements}
          weekStart={weekStart}
          restDays={restDays}
          habits={habitsByPeriod.daily}
          compact={denseBoard}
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
          key={`${celeb.perfect ? "perfect" : "bingo"}-${celeb.count}-${celeb.line.join("-")}`}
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
          perfect={celeb.perfect}
          allLines={celeb.allLines}
          onCalendar={() => setCeleb(null)}
          onDismiss={() => setCeleb(null)}
        />
      )}
    </div>
  );
}

function homePillBtn(opts: CSSProperties & { dense?: boolean } = {}): CSSProperties {
  const { dense, ...overrides } = opts;
  return {
    border: "1px solid #c5ddd0",
    background: "white",
    borderRadius: 99,
    padding: dense ? "3px 8px" : "4px 10px",
    fontSize: dense ? 9 : 10,
    fontWeight: 800,
    color: "#4e8f70",
    cursor: "pointer",
    fontFamily: "inherit",
    whiteSpace: "nowrap",
    flexShrink: 0,
    ...overrides,
  };
}

function Badge({
  label,
  value,
  accent,
  dense,
}: {
  label: string;
  value: string;
  accent?: boolean;
  dense?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: dense ? 3 : 4,
        background: accent ? "#edf9f2" : "white",
        border: `1px solid ${accent ? "#8ec4a8" : "#e4efe8"}`,
        borderRadius: 99,
        padding: dense ? "3px 7px" : "4px 10px",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: dense ? 8 : 9, fontWeight: 700, color: "#a8bfb4" }}>{label}</span>
      <span
        style={{
          fontSize: dense ? 10 : 11,
          fontWeight: 800,
          color: accent ? "#3c7259" : "#253028",
        }}
      >
        {value}
      </span>
    </div>
  );
}
