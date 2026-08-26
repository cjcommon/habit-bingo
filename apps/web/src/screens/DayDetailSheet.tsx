import { calcHabitStreak } from "@habit-bingo/utils";
import { HABIT_CATEGORY_COLOR } from "@habit-bingo/types";
import { DAY_ABBR, HABIT_COLORS } from "../constants";
import type { HabitCell } from "../lib/storage";

export function DayDetailSheet({
  dayKey: dk,
  habits,
  indices,
  restDays = [],
  dailyLog = {},
  onToggleRest,
  onRemove,
  onClose,
}: {
  dayKey: string;
  habits: HabitCell[];
  indices: number[];
  restDays?: string[];
  dailyLog?: Record<string, number[]>;
  onToggleRest?: () => void;
  onRemove: (idx: number) => void;
  onClose: () => void;
}) {
  const [, m, d] = dk.split("-");
  const weekDay = DAY_ABBR[new Date(dk).getDay()];
  const isRest = restDays.includes(dk);

  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 50,
        background: "rgba(28,40,32,0.4)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      <div
        className="sheet-enter"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          background: "#fff",
          borderRadius: "20px 20px 0 0",
          padding: "10px 20px calc(28px + var(--app-pad-bottom))",
          maxHeight: "55%",
          overflowY: "auto",
        }}
      >
        <div style={{ width: 36, height: 4, borderRadius: 99, background: "#d5e5db", margin: "0 auto 14px" }} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
            gap: 12,
          }}
        >
          <div style={{ fontSize: 17, fontWeight: 800, color: "#253028" }}>
            {+m}月{+d}日（{weekDay}）
            {isRest && (
              <span style={{ marginLeft: 8, fontSize: 11, color: "#a67a32", fontWeight: 700 }}>
                お休み
              </span>
            )}
          </div>
          {onToggleRest && (
            <button
              type="button"
              onClick={onToggleRest}
              style={{
                border: "1px solid #e4d0a8",
                background: isRest ? "#fbf6ee" : "white",
                borderRadius: 10,
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 800,
                color: "#a67a32",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              {isRest ? "お休み解除" : "お休みにする"}
            </button>
          )}
        </div>
        {indices.length === 0 ? (
          <div style={{ fontSize: 13, color: "#b0c8bb", padding: "8px 0 16px" }}>
            この日の記録はまだありません
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {indices.map((idx) => {
              const streak = calcHabitStreak(dailyLog, idx, restDays);
              const habit = habits[idx];
              const color = habit?.category
                ? HABIT_CATEGORY_COLOR[habit.category]
                : HABIT_COLORS[idx % HABIT_COLORS.length];
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: "1px solid #eef5f1",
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
                    {habit?.label ?? `習慣${idx + 1}`}
                    {habit?.note ? (
                      <span style={{ display: "block", fontSize: 11, color: "#7a9182", fontWeight: 600 }}>
                        {habit.note}
                      </span>
                    ) : null}
                    {streak > 0 && (
                      <span style={{ display: "block", fontSize: 10, color: "#e8714a", fontWeight: 700 }}>
                        連続 {streak} 日
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(idx)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#e8714a",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    取り消す
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
