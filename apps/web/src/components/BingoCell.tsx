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
  dense,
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
  dense?: boolean;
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
  const borderW = dense ? "1px" : "1.5px";
  const borderColor = isFree
    ? "#3c7259"
    : skipped
      ? "#e4d0a8"
      : frozen
        ? "#c5d0ca"
        : catColor
          ? catColor
          : onReachLine && !stamped
            ? "#8ec4a8"
            : "#d4e8dc";
  const labelSize = compact ? (dense ? 9 : 10) : 12;
  const stampLabelSize = compact ? (dense ? 8 : 9) : 11;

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
        border: `${borderW} solid ${borderColor}`,
        borderRadius: compact ? (dense ? 7 : 10) : 14,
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
            width: dense ? 3 : 4,
            background: catColor,
          }}
        />
      )}
      {(frozen || skipped) && (
        <div
          style={{
            position: "absolute",
            top: dense ? 2 : 4,
            left: dense ? 4 : 6,
            fontSize: dense ? 7 : 8,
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
            top: dense ? 3 : 5,
            right: dense ? 3 : 5,
            width: dense ? 4 : 5,
            height: dense ? 4 : 5,
            borderRadius: "50%",
            background: "#6aaa8a",
          }}
        />
      )}
      <span
        style={{
          fontSize: labelSize,
          fontWeight: 700,
          color: isFree ? "white" : stamped ? "rgba(37,48,40,0.28)" : "#3d5046",
          textAlign: "center",
          lineHeight: dense ? 1.2 : 1.3,
          padding: dense ? "1px 2px" : "2px 4px",
          wordBreak: "break-all",
          zIndex: 1,
        }}
      >
        {habit}
        {!isFree && cell.note && !stamped && !skipped && !dense && (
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
              fontSize: stampLabelSize,
              fontWeight: 800,
              color: "rgba(255,255,255,0.95)",
              textAlign: "center",
              lineHeight: 1.2,
              padding: dense ? "0 3px" : "0 6px",
              transform: `rotate(${-rot}deg)`,
              wordBreak: "break-all",
            }}
          >
            {cell.label}
          </span>
          {cell.note && !dense && (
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
              fontSize: dense ? 8 : 9,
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
