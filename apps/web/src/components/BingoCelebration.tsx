import { useEffect, useMemo, useState } from "react";
import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE, cellCount } from "@habit-bingo/types";
import { maxBingoLines } from "@habit-bingo/utils";

const CONFETTI = [
  { left: "6%", color: "#e8714a", w: 8, h: 5, delay: "0s", dur: "2.0s", cw: true },
  { left: "24%", color: "#e8714a", w: 9, h: 4, delay: "0.22s", dur: "2.2s", cw: true },
  { left: "44%", color: "#6aaa8a", w: 5, h: 7, delay: "0.05s", dur: "1.95s", cw: false },
  { left: "64%", color: "#e8714a", w: 7, h: 4, delay: "0.18s", dur: "1.75s", cw: true },
  { left: "84%", color: "#9dc8b0", w: 5, h: 5, delay: "0.15s", dur: "1.9s", cw: false },
  { left: "34%", color: "#6aaa8a", w: 6, h: 4, delay: "0.32s", dur: "2.1s", cw: true },
  { left: "74%", color: "#e8714a", w: 5, h: 6, delay: "0s", dur: "2.3s", cw: false },
];

const PERFECT_CONFETTI = [
  { left: "4%", color: "#ffd07a", w: 9, h: 5, delay: "0s", dur: "2.4s", cw: true },
  { left: "14%", color: "#e8714a", w: 7, h: 4, delay: "0.08s", dur: "2.1s", cw: false },
  { left: "26%", color: "#fff2cc", w: 6, h: 6, delay: "0.15s", dur: "2.5s", cw: true },
  { left: "38%", color: "#6aaa8a", w: 8, h: 4, delay: "0.04s", dur: "2.0s", cw: false },
  { left: "50%", color: "#ffd07a", w: 5, h: 7, delay: "0.2s", dur: "2.3s", cw: true },
  { left: "62%", color: "#e8714a", w: 9, h: 4, delay: "0.1s", dur: "2.2s", cw: false },
  { left: "74%", color: "#fff2cc", w: 6, h: 5, delay: "0.18s", dur: "2.6s", cw: true },
  { left: "86%", color: "#6aaa8a", w: 7, h: 4, delay: "0.06s", dur: "2.15s", cw: false },
  { left: "18%", color: "#ffb347", w: 5, h: 5, delay: "0.28s", dur: "2.35s", cw: true },
  { left: "56%", color: "#ffb347", w: 8, h: 5, delay: "0.12s", dur: "2.45s", cw: false },
  { left: "92%", color: "#ffd07a", w: 6, h: 4, delay: "0.24s", dur: "2.05s", cw: true },
  { left: "44%", color: "#e8714a", w: 5, h: 6, delay: "0.32s", dur: "2.55s", cw: false },
];

const VIEW = 168;
const GAP = 9;

function cellLayout(size: BoardSize) {
  const cell = (VIEW - GAP * (size - 1)) / size;
  const step = cell + GAP;
  const radius = Math.max(6, cell * 0.2);
  const stampR = Math.max(10, cell * 0.38);
  return { cell, step, radius, stampR };
}

export function cellCenter(idx: number, size: BoardSize = BOARD_SIZE): { x: number; y: number } {
  const { cell, step } = cellLayout(size);
  const col = idx % size;
  const row = Math.floor(idx / size);
  return { x: col * step + cell / 2, y: row * step + cell / 2 };
}

function lineGeometry(line: number[], size: BoardSize) {
  if (line.length === 0) {
    return { x1: 0, y1: 0, x2: 0, y2: 0, len: 0 };
  }
  const a = cellCenter(line[0], size);
  const b = cellCenter(line[line.length - 1], size);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = len ? dx / len : 0;
  const uy = len ? dy / len : 0;
  const pad = 10;
  return {
    x1: a.x - ux * pad,
    y1: a.y - uy * pad,
    x2: b.x + ux * pad,
    y2: b.y + uy * pad,
    len: len + pad * 2,
  };
}

export function BingoCelebration({
  completedLine,
  stampedSet,
  lineCount,
  boardSize = BOARD_SIZE,
  perfect = false,
  allLines = [],
  onCalendar,
  onDismiss,
}: {
  completedLine: number[];
  stampedSet: Set<number>;
  lineCount: number;
  boardSize?: BoardSize;
  perfect?: boolean;
  allLines?: number[][];
  onCalendar: () => void;
  onDismiss: () => void;
}) {
  const layout = cellLayout(boardSize);
  const geo = lineGeometry(completedLine, boardSize);
  const lineKey = completedLine.join("-");
  const perfectKey = perfect ? allLines.map((l) => l.join("-")).join("|") : "";
  const totalLines = maxBingoLines(boardSize);
  const total = cellCount(boardSize);
  const confetti = perfect ? PERFECT_CONFETTI : CONFETTI;

  const lineGeos = useMemo(
    () => (perfect ? allLines.map((line) => lineGeometry(line, boardSize)) : []),
    [allLines, boardSize, perfect],
  );

  const [lineOffset, setLineOffset] = useState(geo.len);
  const [lineOffsets, setLineOffsets] = useState<number[]>(() => lineGeos.map((g) => g.len));

  useEffect(() => {
    if (perfect && lineGeos.length > 0) {
      setLineOffsets(lineGeos.map((g) => g.len));
      const timers = lineGeos.map((g, i) =>
        window.setTimeout(() => {
          setLineOffsets((prev) => {
            const next = [...prev];
            next[i] = 0;
            return next;
          });
        }, 320 + i * 90),
      );
      return () => timers.forEach((t) => window.clearTimeout(t));
    }

    setLineOffset(geo.len);
    const t = window.setTimeout(() => setLineOffset(0), 380);
    return () => window.clearTimeout(t);
  }, [lineKey, geo.len, perfect, perfectKey, lineGeos]);

  const highlightedCells = useMemo(() => {
    if (perfect) {
      return new Set(Array.from({ length: total }, (_, i) => i));
    }
    return new Set(completedLine);
  }, [completedLine, perfect, total]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        background: perfect
          ? "radial-gradient(circle at 50% 28%, rgba(255, 200, 110, 0.22) 0%, rgba(18, 30, 22, 0.88) 55%)"
          : "rgba(18, 30, 22, 0.82)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {confetti.map((c, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.left,
              top: 0,
              width: c.w,
              height: c.h,
              background: c.color,
              borderRadius: c.h === c.w ? "50%" : 2,
              animationName: c.cw ? "confettiFallCW" : "confettiFallCCW",
              animationDuration: c.dur,
              animationDelay: c.delay,
              animationTimingFunction: "cubic-bezier(0.25,0.46,0.45,0.94)",
              animationFillMode: "both",
            }}
          />
        ))}
      </div>

      {perfect && (
        <div
          className="celeb-perfect-ring"
          style={{
            position: "absolute",
            width: 220,
            height: 220,
            borderRadius: "50%",
            border: "2px solid rgba(255, 210, 120, 0.45)",
            pointerEvents: "none",
          }}
        />
      )}

      <div
        className={perfect ? "celeb-enter" : undefined}
        style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0 32px" }}
      >
        <svg
          width={VIEW}
          height={VIEW}
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          className={perfect ? "celeb-perfect-board" : undefined}
          style={{ marginBottom: 24 }}
        >
          {Array.from({ length: total }, (_, i) => {
            const col = i % boardSize;
            const row = Math.floor(i / boardSize);
            const onLine = highlightedCells.has(i);
            const stamped = stampedSet.has(i);
            return (
              <rect
                key={i}
                x={col * layout.step}
                y={row * layout.step}
                width={layout.cell}
                height={layout.cell}
                rx={layout.radius}
                fill={
                  perfect
                    ? stamped
                      ? "rgba(255, 200, 110, 0.28)"
                      : "rgba(255, 255, 255, 0.1)"
                    : onLine
                      ? "rgba(106,170,138,0.18)"
                      : "rgba(255,255,255,0.08)"
                }
                stroke={
                  perfect
                    ? "rgba(255, 210, 120, 0.55)"
                    : onLine
                      ? "rgba(106,170,138,0.4)"
                      : "rgba(255,255,255,0.12)"
                }
              />
            );
          })}
          {Array.from({ length: total }, (_, i) => {
            if (!stampedSet.has(i)) return null;
            const { x, y } = cellCenter(i, boardSize);
            return (
              <circle
                key={`s-${i}`}
                cx={x}
                cy={y}
                r={layout.stampR}
                fill={perfect ? "#ffb347" : "#e8714a"}
              />
            );
          })}
          {perfect
            ? lineGeos.map((g, i) =>
                g.len > 0 ? (
                  <line
                    key={`pl-${i}`}
                    x1={g.x1}
                    y1={g.y1}
                    x2={g.x2}
                    y2={g.y2}
                    stroke="#ffd07a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={g.len}
                    strokeDashoffset={lineOffsets[i] ?? g.len}
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  />
                ) : null,
              )
            : geo.len > 0 && (
                <line
                  x1={geo.x1}
                  y1={geo.y1}
                  x2={geo.x2}
                  y2={geo.y2}
                  stroke="#6aaa8a"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={geo.len}
                  strokeDashoffset={lineOffset}
                  style={{ transition: "stroke-dashoffset 0.55s ease" }}
                />
              )}
        </svg>

        {perfect ? (
          <>
            <div
              className="celeb-perfect-title"
              style={{
                fontSize: 42,
                fontWeight: 800,
                background: "linear-gradient(135deg, #fff2cc 0%, #ffb347 45%, #e8714a 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                marginBottom: 10,
              }}
            >
              パーフェクト！
            </div>
            <div
              style={{
                fontSize: 15,
                color: "rgba(255, 240, 210, 0.92)",
                marginBottom: 8,
                textAlign: "center",
                fontWeight: 700,
              }}
            >
              全 {totalLines} ライン達成
            </div>
            <div
              style={{
                fontSize: 13,
                color: "rgba(255, 255, 255, 0.55)",
                marginBottom: 28,
                textAlign: "center",
              }}
            >
              盤上のラインをすべてそろえました
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 40, fontWeight: 800, color: "white", marginBottom: 10 }}>ビンゴ！</div>
            <div style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", marginBottom: 28, textAlign: "center" }}>
              {completedLine.length}つの習慣がつながりました
              {lineCount > 1 && (
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 4 }}>
                  累計 {lineCount} ライン達成
                </div>
              )}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onCalendar}
          style={{
            width: 260,
            padding: "14px 0",
            background: perfect
              ? "linear-gradient(135deg, #ffb347 0%, #e8714a 100%)"
              : "linear-gradient(135deg, #6aaa8a, #4e8f70)",
            border: "none",
            borderRadius: 16,
            fontSize: 15,
            fontWeight: 800,
            color: "white",
            cursor: "pointer",
            fontFamily: "inherit",
            marginBottom: 10,
            boxShadow: perfect ? "0 6px 20px rgba(232, 113, 74, 0.35)" : undefined,
          }}
        >
          カレンダーを見る
        </button>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            width: 260,
            padding: "12px 0",
            background: "rgba(255,255,255,0.1)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: 16,
            fontSize: 14,
            fontWeight: 700,
            color: "rgba(255,255,255,0.8)",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          つづける
        </button>
      </div>
    </div>
  );
}
