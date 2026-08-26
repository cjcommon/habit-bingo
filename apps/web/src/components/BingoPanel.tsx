import { useMemo } from "react";
import type { BoardSize, HabitPeriod, WeekStart } from "@habit-bingo/types";
import { cellCount, freeIndexFor, PERIOD_LABEL } from "@habit-bingo/types";
import { completedLines, reachLines } from "@habit-bingo/utils";
import { visibleStamps } from "../lib/bingo";
import type { CellStamps, HabitCell } from "../lib/storage";
import { BingoCell } from "./BingoCell";
import { PeriodTabs } from "./PeriodTabs";

export function BingoPanel({
  period,
  onPeriodChange,
  habits,
  stamps,
  onToggleStamp,
  onEdit,
  onHistory,
  onShare,
  animatingCell,
  freeSpace,
  weekStart = 0,
  boardSize,
  skippedIndices = [],
  onToggleSkip,
  showSkip = false,
}: {
  period: HabitPeriod;
  onPeriodChange: (p: HabitPeriod) => void;
  habits: HabitCell[];
  stamps: CellStamps;
  onToggleStamp: (i: number) => void;
  onEdit: () => void;
  onHistory: () => void;
  onShare?: () => void;
  animatingCell: number | null;
  freeSpace: boolean;
  weekStart?: WeekStart;
  boardSize: BoardSize;
  skippedIndices?: number[];
  onToggleSkip?: (i: number) => void;
  showSkip?: boolean;
}) {
  const total = cellCount(boardSize);
  const freeIdx = freeIndexFor(boardSize);
  const skipSet = useMemo(() => new Set(skippedIndices), [skippedIndices]);
  const shown = visibleStamps(stamps, freeSpace, period, weekStart, boardSize);
  const done = Object.keys(shown).length;
  const compLines = useMemo(() => completedLines(shown, boardSize), [shown, boardSize]);
  const rLines = useMemo(() => reachLines(shown, boardSize), [shown, boardSize]);
  const reachCells = useMemo(() => {
    const s = new Set<number>();
    rLines.forEach((l) => l.forEach((i) => s.add(i)));
    return s;
  }, [rLines]);

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: "8px 12px 12px",
        background: "rgba(255,255,255,0.72)",
        borderTop: "1px solid #c5ddd0",
      }}
    >
      <PeriodTabs active={period} onChange={onPeriodChange} />

      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          marginTop: 8,
          marginBottom: 6,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
          <span style={{ fontSize: 18, fontWeight: 800, color: "#e8714a", lineHeight: 1 }}>
            {done}
          </span>
          <span style={{ fontSize: 11, color: "#b0c8bb", fontWeight: 600 }}>
            / {total} マス（{boardSize}×{boardSize}）
          </span>
          <span
            style={{
              marginLeft: 6,
              fontSize: 10,
              fontWeight: 700,
              color: "#6aaa8a",
              background: "#edf9f2",
              padding: "2px 7px",
              borderRadius: 99,
            }}
          >
            {PERIOD_LABEL[period]}
          </span>
        </div>
        {compLines.length > 0 && (
          <span style={{ fontSize: 10, fontWeight: 700, color: "#4e8f70" }}>
            {compLines.length}ライン
          </span>
        )}
        {rLines.length > 0 && compLines.length === 0 && (
          <span style={{ fontSize: 10, fontWeight: 700, color: "#6aaa8a" }}>
            リーチ×{rLines.length}
          </span>
        )}
      </div>

      <div style={{ height: 4, background: "#e8f5ed", borderRadius: 99, overflow: "hidden", flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${(done / total) * 100}%`,
            background: "linear-gradient(90deg, #8ec4a8 0%, #e8714a 100%)",
            borderRadius: 99,
            transition: "width 0.4s ease",
          }}
        />
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          marginTop: 8,
          display: "grid",
          gridTemplateColumns: `repeat(${boardSize}, 1fr)`,
          gridTemplateRows: `repeat(${boardSize}, 1fr)`,
          gap: boardSize >= 5 ? 4 : 6,
        }}
      >
        {habits.map((habit, i) => (
          <BingoCell
            key={`${period}-${i}`}
            index={i}
            cell={habit}
            stampDate={shown[i] ?? null}
            onReachLine={reachCells.has(i)}
            animating={animatingCell === i}
            onClick={() => onToggleStamp(i)}
            onLongPress={
              showSkip && onToggleSkip ? () => onToggleSkip(i) : undefined
            }
            compact
            isFree={freeSpace && freeIdx != null && i === freeIdx}
            isSkipped={skipSet.has(i)}
          />
        ))}
      </div>

      <div
        style={{
          textAlign: "center",
          paddingTop: 10,
          paddingBottom: 4,
          flexShrink: 0,
          /* Extra hit area so taps aren't swallowed by OS/browser chrome */
          minHeight: 44,
        }}
      >
        <button
          type="button"
          onClick={onEdit}
          style={{
            background: "none",
            border: "none",
            fontSize: 12,
            fontWeight: 700,
            color: "#8ec4a8",
            cursor: "pointer",
            fontFamily: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            padding: "10px 8px",
          }}
        >
          {PERIOD_LABEL[period]}のマスを編集
        </button>
        <button
          type="button"
          onClick={onHistory}
          style={{
            marginLeft: 8,
            background: "none",
            border: "none",
            fontSize: 12,
            fontWeight: 700,
            color: "#8ec4a8",
            cursor: "pointer",
            fontFamily: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            padding: "10px 8px",
          }}
        >
          過去の盤
        </button>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            style={{
              marginLeft: 8,
              background: "none",
              border: "none",
              fontSize: 12,
              fontWeight: 700,
              color: "#8ec4a8",
              cursor: "pointer",
              fontFamily: "inherit",
              textDecoration: "underline",
              textUnderlineOffset: 3,
              padding: "10px 8px",
            }}
          >
            画像で共有
          </button>
        )}
        {showSkip && (
          <div style={{ marginTop: 6, fontSize: 10, color: "#a8bfb4", fontWeight: 600 }}>
            長押しで「今日休み」
          </div>
        )}
      </div>
    </div>
  );
}
