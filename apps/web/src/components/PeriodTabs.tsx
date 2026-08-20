import type { HabitPeriod } from "@habit-bingo/types";
import { PERIODS, PERIOD_LABEL } from "@habit-bingo/types";

export function PeriodTabs({
  active,
  onChange,
}: {
  active: HabitPeriod;
  onChange: (p: HabitPeriod) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        padding: 3,
        background: "#e5f0ea",
        borderRadius: 12,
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
              fontSize: 11,
              fontWeight: 800,
              padding: "8px 4px",
              borderRadius: 9,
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
