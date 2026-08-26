import { useRef } from "react";
import { fmtStampDate } from "@habit-bingo/utils";
import { HABIT_CATEGORY_COLOR } from "@habit-bingo/types";
import { STAMP_ROTS } from "../constants";
import type { HabitCell } from "../lib/storage";

export function BingoCell({
  index,
  cell,
  stampDate,
  onReachLine,
  animating,
  onClick,
  onLongPress,
  compact,
  isFree,
  isSkipped,
}: {
  index: number;
  cell: HabitCell;
  stampDate: string | null;
  onReachLine: boolean;
  animating: boolean;
  onClick: () => void;
  onLongPress?: () => void;
  compact?: boolean;
  isFree?: boolean;
  isSkipped?: boolean;
}) {
  const rot = STAMP_ROTS[index % STAMP_ROTS.length];
  const stamped = stampDate !== null || Boolean(isFree);
  const habit = isFree ? "FREE" : cell.label;
  const frozen = Boolean(cell.frozen) && !isFree;
  const skipped = Boolean(isSkipped) && !isFree && !frozen;
  const catColor = cell.category ? HABIT_CATEGORY_COLOR[cell.category] : null;
  const stampColor = catColor ?? "rgba(232,113,74,0.82)";
  const timer = useRef<number | null>(null);
  const locked = isFree || frozen || skipped;

  function clearTimer() {
    if (timer.current != null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }

  return (
    <div
      onClick={locked ? undefined : onClick}
      onPointerDown={() => {
        if (!onLongPress || isFree || frozen) return;
        clearTimer();
        timer.current = window.setTimeout(() => {
          timer.current = null;
          onLongPress();
        }, 450);
      }}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      style={{
        position: "relative",
        background:
          isFree
            ? "linear-gradient(135deg, #6aaa8a, #3c7259)"
            : skipped
              ? "#f7f3ea"
              : frozen
                ? "#eef2f0"
                : onReachLine && !stamped
                  ? "linear-gradient(135deg, #f0f9f4, #e4f4ea)"
                  : "#ffffff",
        border: `1.5px solid ${
          isFree
            ? "#3c7259"
            : skipped
              ? "#e4d0a8"
              : frozen
                ? "#c5d0ca"
                : catColor
                  ? catColor
                  : onReachLine && !stamped
                    ? "#8ec4a8"
                    : "#d4e8dc"
        }`,
        borderRadius: compact ? 10 : 14,
        cursor: locked ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        userSelect: "none",
        minHeight: 0,
        opacity: frozen || skipped ? 0.78 : 1,
      }}
    >
      {catColor && !isFree && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            background: catColor,
          }}
        />
      )}
      {(frozen || skipped) && (
        <div
          style={{
            position: "absolute",
            top: 4,
            left: 6,
            fontSize: 8,
            fontWeight: 800,
            color: skipped ? "#a67a32" : "#7a9182",
            zIndex: 3,
          }}
        >
          {skipped ? "今日休み" : "凍結"}
        </div>
      )}
      {onReachLine && !stamped && !isFree && !frozen && !skipped && (
        <div
          style={{
            position: "absolute",
            top: 5,
            right: 5,
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "#6aaa8a",
          }}
        />
      )}
      <span
        style={{
          fontSize: compact ? 10 : 12,
          fontWeight: 700,
          color: isFree ? "white" : stamped ? "rgba(37,48,40,0.28)" : "#3d5046",
          textAlign: "center",
          lineHeight: 1.3,
          padding: "2px 4px",
          wordBreak: "break-all",
          zIndex: 1,
        }}
      >
        {habit}
        {!isFree && cell.note && !stamped && !skipped && (
          <span style={{ display: "block", fontSize: 8, fontWeight: 600, color: "#7a9182" }}>
            {cell.note}
          </span>
        )}
      </span>
      {stamped && !isFree && (
        <div
          className={animating ? "stamp-pop" : ""}
          style={
            {
              "--rot": `${rot}deg`,
              position: "absolute",
              top: "50%",
              left: "50%",
              width: "84%",
              aspectRatio: "1",
              transform: `translate(-50%, -50%) rotate(${rot}deg)`,
              borderRadius: "50%",
              background: stampColor,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              zIndex: 2,
              opacity: frozen ? 0.55 : 0.82,
            } as React.CSSProperties
          }
        >
          <span
            style={{
              fontSize: compact ? 9 : 11,
              fontWeight: 800,
              color: "rgba(255,255,255,0.95)",
              textAlign: "center",
              lineHeight: 1.2,
              padding: "0 6px",
              transform: `rotate(${-rot}deg)`,
              wordBreak: "break-all",
            }}
          >
            {cell.label}
          </span>
          {cell.note && (
            <span
              style={{
                fontSize: 8,
                fontWeight: 600,
                color: "rgba(255,255,255,0.8)",
                transform: `rotate(${-rot}deg)`,
              }}
            >
              {cell.note}
            </span>
          )}
          <span
            style={{
              fontSize: 9,
              fontWeight: 600,
              color: "rgba(255,255,255,0.7)",
              transform: `rotate(${-rot}deg)`,
            }}
          >
            {cell.goal > 0
              ? `${cell.times}/${cell.goal}`
              : stampDate
                ? fmtStampDate(stampDate)
                : ""}
          </span>
        </div>
      )}
    </div>
  );
}
