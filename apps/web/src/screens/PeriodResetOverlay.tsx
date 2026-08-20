import type { HabitPeriod } from "@habit-bingo/types";
import { RESET_COPY } from "../constants";

export function PeriodResetOverlay({
  period,
  onDismiss,
}: {
  period: HabitPeriod;
  onDismiss: () => void;
}) {
  const copy = RESET_COPY[period];
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 90,
        background: "rgba(18, 30, 22, 0.72)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 28,
      }}
    >
      <div
        className="reset-pop"
        style={{
          width: "100%",
          maxWidth: 300,
          background: "white",
          borderRadius: 22,
          padding: "28px 22px 22px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            margin: "0 auto 14px",
            borderRadius: 16,
            background: "linear-gradient(140deg, #6aaa8a, #3c7259)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          {period === "daily" ? "日" : period === "weekly" ? "週" : "月"}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#253028", marginBottom: 8 }}>
          {copy.title}
        </div>
        <div style={{ fontSize: 13, color: "#7a9182", fontWeight: 600, marginBottom: 22, lineHeight: 1.5 }}>
          {copy.sub}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            width: "100%",
            padding: "13px 0",
            background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
            border: "none",
            borderRadius: 14,
            fontSize: 15,
            fontWeight: 800,
            color: "white",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          はじめる
        </button>
      </div>
    </div>
  );
}
