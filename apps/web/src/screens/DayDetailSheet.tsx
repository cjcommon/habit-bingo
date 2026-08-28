import { HABIT_CATEGORY_COLOR } from "@habit-bingo/types";
import { DAY_ABBR, HABIT_COLORS } from "../constants";
import type {
  CalendarStamp,
  GoalAchievement,
  HabitCell,
  PeriodGoalAchievements,
} from "../lib/storage";

export function DayDetailSheet({
  dayKey: dk,
  habits,
  indices,
  periodStamps,
  goalAchievement,
  periodGoalAchievements,
  restDays = [],
  onToggleRest,
  onRemove,
  onClose,
}: {
  dayKey: string;
  habits: HabitCell[];
  indices: number[];
  periodStamps?: CalendarStamp[];
  goalAchievement?: GoalAchievement;
  periodGoalAchievements?: PeriodGoalAchievements;
  restDays?: string[];
  onToggleRest?: () => void;
  onRemove: (idx: number) => void;
  onClose: () => void;
}) {
  const [, m, d] = dk.split("-");
  const weekDay = DAY_ABBR[new Date(dk).getDay()];
  const isRest = restDays.includes(dk);
  const loggedStamps = [
    ...(periodStamps ?? []),
    ...indices
      .filter(
        (index) =>
          !(periodStamps ?? []).some(
            (stamp) => stamp.period === "daily" && stamp.index === index,
          ),
      )
      .map((index) => ({
        period: "daily" as const,
        index,
        label: habits[index]?.label ?? "",
      })),
  ];
  const achievedGoals = (["daily", "weekly", "monthly"] as const)
    .map((period) => ({
      period,
      achievement:
        periodGoalAchievements?.[period]?.[dk] ??
        (period === "daily" ? goalAchievement : undefined),
    }))
    .flatMap((item) =>
      item.achievement ? [{ period: item.period, achievement: item.achievement }] : [],
    );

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
        {achievedGoals.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {achievedGoals.map(({ period, achievement }) => (
              <div
                key={period}
                style={{
                  padding: "7px 9px",
                  borderRadius: 9,
                  background: "#fff8e8",
                  color: "#a67a32",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                🎯 {period === "daily" ? "デイリー" : period === "weekly" ? "ウィークリー" : "マンスリー"}目標
                （{achievement.targetLines}ライン）達成
              </div>
            ))}
          </div>
        )}
        {loggedStamps.length === 0 ? (
          <div style={{ fontSize: 13, color: "#b0c8bb", padding: "8px 0 16px" }}>
            この日の記録はまだありません
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {loggedStamps.map((stamp, stampIndex) => {
              const habit = stamp.period === "daily" ? habits[stamp.index] : undefined;
              const periodLabel =
                stamp.period === "daily"
                  ? "デイリー"
                  : stamp.period === "weekly"
                    ? "ウィークリー"
                    : "マンスリー";
              const color = habit?.category
                ? HABIT_CATEGORY_COLOR[habit.category]
                : stamp.period === "daily"
                  ? HABIT_COLORS[stamp.index % HABIT_COLORS.length]
                  : stamp.period === "weekly"
                    ? "#7090e0"
                    : "#c4964a";
              return (
                <div
                  key={`${stamp.period}-${stamp.index}-${stampIndex}`}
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
                    {stamp.label || habit?.label || `習慣${stamp.index + 1}`}
                    <span
                      style={{
                        display: "inline-block",
                        marginLeft: 7,
                        padding: "2px 5px",
                        borderRadius: 4,
                        background: color,
                        color: "white",
                        fontSize: 9,
                        fontWeight: 800,
                        verticalAlign: "middle",
                      }}
                    >
                      {periodLabel}
                    </span>
                    {habit?.note ? (
                      <span style={{ display: "block", fontSize: 11, color: "#7a9182", fontWeight: 600 }}>
                        {habit.note}
                      </span>
                    ) : null}
                  </span>
                  {stamp.period === "daily" && (
                    <button
                      type="button"
                      onClick={() => onRemove(stamp.index)}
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
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
