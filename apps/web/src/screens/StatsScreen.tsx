import { calcHabitStreak, type DayStat } from "@habit-bingo/utils";
import type { BoardSize } from "@habit-bingo/types";
import {
  BOARD_SIZE,
  cellCount,
  freeIndexFor,
  HABIT_CATEGORY_COLOR,
} from "@habit-bingo/types";
import { HABIT_COLORS } from "../constants";
import type { HabitCell } from "../lib/storage";
import { ScreenHeader } from "../components/ScreenHeader";

export function StatsScreen({
  dayStats,
  dailyLog,
  habits,
  restDays,
  streak,
  boardSize = BOARD_SIZE,
  onBack,
}: {
  dayStats: DayStat[];
  dailyLog: Record<string, number[]>;
  habits: HabitCell[];
  restDays: string[];
  streak: number;
  boardSize?: BoardSize;
  onBack: () => void;
}) {
  const maxCount = Math.max(1, ...dayStats.map((d) => (d.count < 0 ? 0 : d.count)));
  const total = cellCount(boardSize);
  const freeIdx = freeIndexFor(boardSize);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader title="統計" onBack={onBack} />
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#253028", marginBottom: 8 }}>
          直近14日の達成数
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 4,
            height: 120,
            padding: "8px 4px",
            background: "white",
            borderRadius: 14,
            border: "1px solid #e4efe8",
            marginBottom: 20,
          }}
        >
          {dayStats.map((d) => {
            const rest = d.count < 0;
            const h = rest ? 8 : Math.max(4, (d.count / maxCount) * 96);
            return (
              <div
                key={d.date}
                title={`${d.date}: ${rest ? "お休み" : `${d.count}/${total}`}`}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 4,
                  background: rest
                    ? "#e4d0a8"
                    : `linear-gradient(180deg, #8ec4a8, #4e8f70)`,
                  opacity: rest ? 0.7 : 0.35 + d.rate * 0.65,
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            background: "white",
            borderRadius: 14,
            border: "1px solid #e4efe8",
            padding: "14px 16px",
            marginBottom: 20,
          }}
        >
          <div style={{ fontSize: 12, color: "#7a9182", fontWeight: 700 }}>連続日数</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#e8714a", marginTop: 4 }}>
            {streak}
            <span style={{ fontSize: 14, color: "#7a9182", marginLeft: 4 }}>日</span>
          </div>
        </div>

        <div style={{ fontSize: 13, fontWeight: 800, color: "#253028", marginBottom: 8 }}>
          マス別ストリーク（デイリー）
        </div>
        <div style={{ background: "white", borderRadius: 14, border: "1px solid #e4efe8" }}>
          {habits.map((h, i) => {
            if (freeIdx != null && i === freeIdx) return null;
            const s = calcHabitStreak(dailyLog, i, restDays);
            const color = h.category
              ? HABIT_CATEGORY_COLOR[h.category]
              : HABIT_COLORS[i % HABIT_COLORS.length];
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  borderBottom: i < habits.length - 1 ? "1px solid #f2f8f4" : "none",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: color,
                  }}
                />
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: "#253028" }}>
                  {h.label || `マス${i + 1}`}
                  {h.note ? (
                    <span style={{ display: "block", fontSize: 11, color: "#7a9182", fontWeight: 600 }}>
                      {h.note}
                    </span>
                  ) : null}
                </span>
                <span style={{ fontSize: 13, fontWeight: 800, color: s > 0 ? "#e8714a" : "#a8bfb4" }}>
                  {s > 0 ? `${s}日` : "—"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
