import { useEffect, useState } from "react";
import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE, cellCount } from "@habit-bingo/types";

const CONFETTI = [
  { left: "6%", color: "#e8714a", w: 8, h: 5, delay: "0s", dur: "2.0s", cw: true },
  { left: "24%", color: "#e8714a", w: 9, h: 4, delay: "0.22s", dur: "2.2s", cw: true },
  { left: "44%", color: "#6aaa8a", w: 5, h: 7, delay: "0.05s", dur: "1.95s", cw: false },
  { left: "64%", color: "#e8714a", w: 7, h: 4, delay: "0.18s", dur: "1.75s", cw: true },
  { left: "84%", color: "#9dc8b0", w: 5, h: 5, delay: "0.15s", dur: "1.9s", cw: false },
  { left: "34%", color: "#6aaa8a", w: 6, h: 4, delay: "0.32s", dur: "2.1s", cw: true },
  { left: "74%", color: "#e8714a", w: 5, h: 6, delay: "0s", dur: "2.3s", cw: false },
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
  onCalendar,
  onDismiss,
  onShare,
}: {
  completedLine: number[];
  stampedSet: Set<number>;
  lineCount: number;
  boardSize?: BoardSize;
  onCalendar: () => void;
  onDismiss: () => void;
  onShare?: () => void;
}) {
  const layout = cellLayout(boardSize);
  const geo = lineGeometry(completedLine, boardSize);
  const [lineOffset, setLineOffset] = useState(geo.len);
  const total = cellCount(boardSize);

  useEffect(() => {
    const t = setTimeout(() => setLineOffset(0), 380);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        background: "rgba(18, 30, 22, 0.82)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {CONFETTI.map((c, i) => (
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
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0 32px" }}>
        <svg width={VIEW} height={VIEW} viewBox={`0 0 ${VIEW} ${VIEW}`} style={{ marginBottom: 24 }}>
          {Array.from({ length: total }, (_, i) => {
            const col = i % boardSize;
            const row = Math.floor(i / boardSize);
            const onLine = completedLine.includes(i);
            return (
              <rect
                key={i}
                x={col * layout.step}
                y={row * layout.step}
                width={layout.cell}
                height={layout.cell}
                rx={layout.radius}
                fill={onLine ? "rgba(106,170,138,0.18)" : "rgba(255,255,255,0.08)"}
                stroke={onLine ? "rgba(106,170,138,0.4)" : "rgba(255,255,255,0.12)"}
              />
            );
          })}
          {Array.from({ length: total }, (_, i) => {
            if (!stampedSet.has(i)) return null;
            const { x, y } = cellCenter(i, boardSize);
            return <circle key={`s-${i}`} cx={x} cy={y} r={layout.stampR} fill="#e8714a" />;
          })}
          {geo.len > 0 && (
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
        <div style={{ fontSize: 40, fontWeight: 800, color: "white", marginBottom: 10 }}>ビンゴ！</div>
        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", marginBottom: 28, textAlign: "center" }}>
          {completedLine.length}つの習慣がつながりました
          {lineCount > 1 && (
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 4 }}>
              累計 {lineCount} ライン達成
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onCalendar}
          style={{
            width: 260,
            padding: "14px 0",
            background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
            border: "none",
            borderRadius: 16,
            fontSize: 15,
            fontWeight: 800,
            color: "white",
            cursor: "pointer",
            fontFamily: "inherit",
            marginBottom: 10,
          }}
        >
          カレンダーを見る
        </button>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            style={{
              width: 260,
              padding: "12px 0",
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.25)",
              borderRadius: 16,
              fontSize: 14,
              fontWeight: 700,
              color: "rgba(255,255,255,0.9)",
              cursor: "pointer",
              fontFamily: "inherit",
              marginBottom: 10,
            }}
          >
            ビンゴを画像で共有
          </button>
        )}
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
