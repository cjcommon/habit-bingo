import type { HabitPeriod } from "@habit-bingo/types";
import { PERIODS, PERIOD_LABEL } from "@habit-bingo/types";

export function PeriodTabs({
  active,
  onChange,
  compact = false,
}: {
  active: HabitPeriod;
  onChange: (p: HabitPeriod) => void;
  compact?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: compact ? 3 : 4,
        padding: compact ? 2 : 3,
        background: "#e5f0ea",
        borderRadius: compact ? 10 : 12,
        flexShrink: 0,
      }}
    >
      {PERIODS.map((period) => {
        const on = active === period;
        return (
          <button
            key={period}
            type="button"
            onClick={() => onChange(period)}
            style={{
              flex: 1,
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: compact ? 10 : 11,
              fontWeight: 800,
              padding: compact ? "5px 2px" : "8px 4px",
              borderRadius: compact ? 8 : 9,
              background: on ? "#ffffff" : "transparent",
              color: on ? "#3c7259" : "#7a9182",
              boxShadow: on ? "0 1px 4px rgba(60,114,89,0.12)" : "none",
              transition: "all 0.15s",
            }}
          >
            {PERIOD_LABEL[period]}
          </button>
        );
      })}
    </div>
  );
}
