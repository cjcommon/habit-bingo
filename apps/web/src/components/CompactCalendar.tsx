import { fmtMonthJp, toDateKey } from "@habit-bingo/utils";
import type { WeekStart } from "@habit-bingo/types";
import { DAY_ABBR } from "../constants";
import { IconChevL, IconChevR } from "./Icons";
import type {
  CalendarStamp,
  GoalAchievement,
  HabitCell,
  PeriodGoalAchievements,
} from "../lib/storage";

const PERIOD_ORDER = ["daily", "weekly", "monthly"] as const;
const PERIOD_SHORT_LABEL = {
  daily: "日",
  weekly: "週",
  monthly: "月",
} as const;
const PERIOD_LABEL = {
  daily: "デイリー",
  weekly: "ウィークリー",
  monthly: "マンスリー",
} as const;
const PERIOD_GOAL_COLOR = {
  daily: "#3c7259",
  weekly: "#4f70b5",
  monthly: "#a67a32",
} as const;

export function CompactCalendar({
  year,
  month,
  onPrev,
  onNext,
  onDaySelect,
  selectedDay,
  dailyLog,
  periodLog = {},
  goalAchievements = {},
  periodGoalAchievements,
  weekStart = 0,
  restDays = [],
  habits = [],
  compact = false,
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  dailyLog: Record<string, number[]>;
  periodLog?: Record<string, CalendarStamp[]>;
  goalAchievements?: Record<string, GoalAchievement>;
  periodGoalAchievements?: PeriodGoalAchievements;
  weekStart?: WeekStart;
  restDays?: string[];
  habits?: HabitCell[];
  compact?: boolean;
}) {
  const today = toDateKey();
  const firstWeekday = new Date(year, month, 1).getDay();
  const pad = weekStart === 1 ? (firstWeekday + 6) % 7 : firstWeekday;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(pad).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const labels =
    weekStart === 1
      ? [...DAY_ABBR.slice(1), DAY_ABBR[0]]
      : DAY_ABBR;

  function mkKey(day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  const goalDateSummary = PERIOD_ORDER
    .map((period) => {
      const records =
        periodGoalAchievements?.[period] ??
        (period === "daily" ? goalAchievements : {});
      const dates = Object.keys(records)
        .filter((key) => key.startsWith(`${year}-${String(month + 1).padStart(2, "0")}-`))
        .map((key) => Number(key.slice(-2)))
        .sort((a, b) => a - b);
      return `${PERIOD_SHORT_LABEL[period]} ${
        dates.length > 0 ? dates.map((date) => `${date}日`).join("・") : "—"
      }`;
    })
    .join("  /  ");

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: compact ? "0 4px 4px" : "0 10px 6px",
        borderTop: "1px solid #c5ddd0",
        background: "rgba(255,255,255,0.55)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: compact ? "0 0 4px" : "2px 0 6px",
          flexShrink: 0,
        }}
      >
        <button type="button" onClick={onPrev} style={{ background: "none", border: "none", cursor: "pointer", padding: compact ? 4 : 6, display: "flex" }}>
          <IconChevL size={compact ? 16 : 18} />
        </button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: compact ? 12 : 14, fontWeight: 800, color: "#253028" }}>{fmtMonthJp(year, month)}</div>
          <div style={{ fontSize: compact ? 7 : 8, color: "#a8bfb4", marginTop: 1 }}>
            日 デイリー · 週 ウィークリー · 月 マンスリー · ✓ 目標
          </div>
          <div style={{ fontSize: compact ? 7 : 8, color: "#7a9182", marginTop: 2 }}>
            目標達成日: {goalDateSummary}
          </div>
        </div>
        <button type="button" onClick={onNext} style={{ background: "none", border: "none", cursor: "pointer", padding: compact ? 4 : 6, display: "flex" }}>
          <IconChevR size={compact ? 16 : 18} />
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", paddingBottom: 4, flexShrink: 0 }}>
        {labels.map((d) => {
          const isSun = d === "日";
          const isSat = d === "土";
          return (
            <div key={d} style={{ textAlign: "center", fontSize: compact ? 9 : 10, fontWeight: 700, color: isSun ? "#e07070" : isSat ? "#7090e0" : "#a8bfb4" }}>
              {d}
            </div>
          );
        })}
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gridTemplateRows: `repeat(${cells.length / 7}, 1fr)`,
          gap: 1,
        }}
      >
        {cells.map((day, ci) => {
          if (!day) return <div key={`e${ci}`} />;
          const key = mkKey(day);
          const indices = dailyLog[key] ?? [];
          const periodEntries = periodLog[key] ?? [];
          const logged = [
            ...periodEntries,
            ...indices
              .filter(
                (index) =>
                  !periodEntries.some(
                    (stamp) => stamp.period === "daily" && stamp.index === index,
                  ),
              )
              .map((index) => ({
                period: "daily" as const,
                index,
                label: habits[index]?.label ?? "",
              })),
          ];
          const periodCounts = logged.reduce((counts, stamp) => {
            counts[stamp.period] += 1;
            return counts;
          }, { daily: 0, weekly: 0, monthly: 0 } as Record<CalendarStamp["period"], number>);
          const loggedPeriods = PERIOD_ORDER.filter(
            (period) => periodCounts[period],
          );
          const goalPeriods = PERIOD_ORDER.filter(
            (period) =>
              Boolean(periodGoalAchievements?.[period]?.[key]) ||
              (period === "daily" && Boolean(goalAchievements[key])),
          );
          const isToday = key === today;
          const isSelected = key === selectedDay;
          const hasData = indices.length > 0;
          const isRest = restDays.includes(key);
          const weekday = new Date(year, month, day).getDay();

          return (
            <button
              key={key}
              type="button"
              onClick={() => onDaySelect(key)}
              title={[
                loggedPeriods.map((period) =>
                  `${PERIOD_LABEL[period]}${periodCounts[period]}件`,
                ),
                goalPeriods.map(
                  (period) =>
                    `${PERIOD_LABEL[period]}目標達成`,
                ),
              ].filter(Boolean).join("・")}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                minHeight: 0,
                background: isSelected
                  ? "rgba(106,170,138,0.16)"
                  : isRest
                    ? "rgba(196,150,74,0.12)"
                    : isToday
                      ? "rgba(106,170,138,0.08)"
                      : "transparent",
                border:
                  isSelected || isToday
                    ? "1.5px solid #6aaa8a"
                    : isRest
                      ? "1.5px solid #e4d0a8"
                      : "1.5px solid transparent",
                borderRadius: compact ? 6 : 8,
                cursor: "pointer",
                fontFamily: "inherit",
                padding: 0,
              }}
            >
              <span
                style={{
                  fontSize: compact ? 11 : 12,
                  fontWeight: isToday || isSelected ? 800 : hasData || isRest ? 700 : 500,
                  lineHeight: 1,
                  color: isToday || isSelected
                    ? "#3c7259"
                    : isRest
                      ? "#a67a32"
                      : weekday === 0
                        ? "#e07070"
                        : weekday === 6
                          ? "#7090e0"
                          : hasData
                            ? "#253028"
                            : "#a8bfb4",
                }}
              >
                {day}
              </span>
              <div style={{ display: "flex", gap: 2, height: compact ? 10 : 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
                {isRest ? (
                  <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#c4964a" }} />
                ) : loggedPeriods.length > 0 ? (
                  loggedPeriods.map((period) => {
                    const color =
                      period === "daily"
                        ? "#6aaa8a"
                        : period === "weekly"
                          ? "#7090e0"
                          : "#c4964a";
                    return (
                      <span
                        key={period}
                        style={{
                          fontSize: compact ? 6 : 7,
                          lineHeight: 1,
                          fontWeight: 800,
                          padding: "1px 2px",
                          borderRadius: 3,
                          background: color,
                          color: "white",
                        }}
                      >
                        {period === "daily" ? "日" : period === "weekly" ? "週" : "月"}
                        {periodCounts[period] > 1 ? periodCounts[period] : ""}
                      </span>
                    );
                  })
                ) : null}
                {goalPeriods.map((period) => (
                  <span
                    key={`goal-${period}`}
                    style={{
                      fontSize: compact ? 6 : 7,
                      lineHeight: 1,
                      fontWeight: 800,
                      color: PERIOD_GOAL_COLOR[period],
                    }}
                  >
                    ✓{PERIOD_SHORT_LABEL[period]}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
