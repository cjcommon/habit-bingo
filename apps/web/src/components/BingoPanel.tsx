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
  animatingCell,
  freeSpace,
  weekStart = 0,
  boardSize,
  skippedIndices = [],
  onToggleSkip,
  showSkip = false,
  isRestToday = false,
  onToggleRestToday,
}: {
  period: HabitPeriod;
  onPeriodChange: (p: HabitPeriod) => void;
  habits: HabitCell[];
  stamps: CellStamps;
  onToggleStamp: (i: number) => void;
  onEdit: () => void;
  onHistory: () => void;
  animatingCell: number | null;
  freeSpace: boolean;
  weekStart?: WeekStart;
  boardSize: BoardSize;
  skippedIndices?: number[];
  onToggleSkip?: (i: number) => void;
  showSkip?: boolean;
  isRestToday?: boolean;
  onToggleRestToday?: () => void;
}) {
  const dense = boardSize >= 5;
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
  const gridGap = dense ? 3 : boardSize >= 5 ? 4 : 6;

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: dense ? "4px 4px 6px" : "8px 12px 12px",
        background: "rgba(255,255,255,0.72)",
        borderBottom: "1px solid #c5ddd0",
      }}
    >
      <PeriodTabs active={period} onChange={onPeriodChange} compact={dense} />

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "2px 6px",
          marginTop: dense ? 4 : 8,
          marginBottom: dense ? 4 : 6,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            gap: "2px 5px",
            minWidth: 0,
            flex: "1 1 120px",
          }}
        >
          <span
            style={{
              fontSize: dense ? 16 : 18,
              fontWeight: 800,
              color: "#e8714a",
              lineHeight: 1,
            }}
          >
            {done}
          </span>
          <span style={{ fontSize: dense ? 10 : 11, color: "#b0c8bb", fontWeight: 600 }}>
            {dense ? `/ ${total}（${boardSize}×${boardSize}）` : `/ ${total} マス（${boardSize}×${boardSize}）`}
          </span>
          <span
            style={{
              fontSize: dense ? 9 : 10,
              fontWeight: 700,
              color: "#6aaa8a",
              background: "#edf9f2",
              padding: dense ? "1px 5px" : "2px 7px",
              borderRadius: 99,
              flexShrink: 0,
            }}
          >
            {PERIOD_LABEL[period]}
          </span>
        </div>
        {compLines.length > 0 && (
          <span style={{ fontSize: dense ? 9 : 10, fontWeight: 700, color: "#4e8f70", flexShrink: 0 }}>
            {compLines.length}ライン
          </span>
        )}
        {rLines.length > 0 && compLines.length === 0 && (
          <span style={{ fontSize: dense ? 9 : 10, fontWeight: 700, color: "#6aaa8a", flexShrink: 0 }}>
            リーチ×{rLines.length}
          </span>
        )}
      </div>

      <div
        style={{
          height: dense ? 3 : 4,
          background: "#e8f5ed",
          borderRadius: 99,
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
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
          marginTop: dense ? 4 : 8,
          display: "grid",
          gridTemplateColumns: `repeat(${boardSize}, 1fr)`,
          gridTemplateRows: `repeat(${boardSize}, 1fr)`,
          gap: gridGap,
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
            dense={dense}
            isFree={freeSpace && freeIdx != null && i === freeIdx}
            isSkipped={skipSet.has(i)}
          />
        ))}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: dense ? 6 : 8,
          paddingTop: dense ? 6 : 10,
          paddingBottom: dense ? 2 : 4,
          flexShrink: 0,
          minHeight: dense ? 36 : 44,
        }}
      >
        <button
          type="button"
          onClick={onEdit}
          style={{
            background: "#6aaa8a",
            border: "none",
            borderRadius: dense ? 8 : 10,
            fontSize: dense ? 11 : 13,
            fontWeight: 800,
            color: "white",
            cursor: "pointer",
            fontFamily: "inherit",
            padding: dense ? "7px 12px" : "10px 16px",
            minHeight: dense ? 34 : 40,
          }}
        >
          {dense ? "マス編集" : `${PERIOD_LABEL[period]}のマスを編集`}
        </button>
        <button
          type="button"
          onClick={onHistory}
          style={{
            background: "none",
            border: "none",
            fontSize: dense ? 11 : 12,
            fontWeight: 700,
            color: "#8ec4a8",
            cursor: "pointer",
            fontFamily: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            padding: dense ? "6px 6px" : "10px 8px",
          }}
        >
          過去の盤
        </button>
        {showSkip && onToggleRestToday && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: dense ? 5 : 8,
              marginTop: dense ? 0 : 2,
              fontSize: dense ? 9 : 10,
              color: "#a8bfb4",
              fontWeight: 600,
            }}
          >
            <button
              type="button"
              onClick={onToggleRestToday}
              style={{
                border: "1px solid #e4d0a8",
                borderRadius: 99,
                background: isRestToday ? "#fbf6ee" : "white",
                color: "#a67a32",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: dense ? 9 : 10,
                fontWeight: 800,
                padding: dense ? "3px 8px" : "4px 10px",
                whiteSpace: "nowrap",
              }}
            >
              {isRestToday ? "お休み解除" : "今日お休み"}
            </button>
            <span>長押しで「今日休み」</span>
          </div>
        )}
      </div>
    </div>
  );
}
