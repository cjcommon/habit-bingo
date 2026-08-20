import { fmtMonthJp, toDateKey } from "@habit-bingo/utils";
import type { WeekStart } from "@habit-bingo/types";
import { HABIT_CATEGORY_COLOR } from "@habit-bingo/types";
import { DAY_ABBR, HABIT_COLORS } from "../constants";
import { IconChevL, IconChevR } from "./Icons";
import type { HabitCell } from "../lib/storage";

export function CompactCalendar({
  year,
  month,
  onPrev,
  onNext,
  onDaySelect,
  selectedDay,
  dailyLog,
  weekStart = 0,
  restDays = [],
  habits = [],
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  dailyLog: Record<string, number[]>;
  weekStart?: WeekStart;
  restDays?: string[];
  habits?: HabitCell[];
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

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: "0 10px 6px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "2px 0 6px",
          flexShrink: 0,
        }}
      >
        <button type="button" onClick={onPrev} style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex" }}>
          <IconChevL size={18} />
        </button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: "#253028" }}>{fmtMonthJp(year, month)}</div>
        </div>
        <button type="button" onClick={onNext} style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex" }}>
          <IconChevR size={18} />
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", paddingBottom: 4, flexShrink: 0 }}>
        {labels.map((d) => {
          const isSun = d === "日";
          const isSat = d === "土";
          return (
            <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: isSun ? "#e07070" : isSat ? "#7090e0" : "#a8bfb4" }}>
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
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "inherit",
                padding: 0,
              }}
            >
              <span
                style={{
                  fontSize: 12,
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
              <div style={{ display: "flex", gap: 2, height: 5, alignItems: "center" }}>
                {isRest ? (
                  <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#c4964a" }} />
                ) : hasData ? (
                  indices.slice(0, 3).map((idx, di) => {
                    const cat = habits[idx]?.category;
                    const color = cat
                      ? HABIT_CATEGORY_COLOR[cat]
                      : HABIT_COLORS[idx % HABIT_COLORS.length];
                    return (
                      <div
                        key={di}
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: "50%",
                          background: color,
                        }}
                      />
                    );
                  })
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
