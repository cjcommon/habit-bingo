import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE, cellCount, freeIndexFor } from "@habit-bingo/types";
import { visibleStamps } from "../lib/bingo";
import type { CellStamps, HabitCell } from "../lib/storage";
import { BingoCell } from "../components/BingoCell";

export function TodayWidget({
  habits,
  stamps,
  freeSpace,
  boardSize = BOARD_SIZE,
  onToggle,
  onOpenApp,
}: {
  habits: HabitCell[];
  stamps: CellStamps;
  freeSpace: boolean;
  boardSize?: BoardSize;
  onToggle: (i: number) => void;
  onOpenApp: () => void;
}) {
  const shown = visibleStamps(stamps, freeSpace, "daily", 0, boardSize);
  const done = Object.keys(shown).length;
  const total = cellCount(boardSize);
  const freeIdx = freeIndexFor(boardSize);
  return (
    <div
      style={{
        minHeight: "100dvh",
        padding:
          "calc(16px + var(--app-safe-top)) 16px calc(16px + var(--app-pad-bottom))",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        background: "var(--sage-50)",
        fontFamily: "var(--font-jp)",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700 }}>今日の盤</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)" }}>
            {done} / {total}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenApp}
          style={{
            border: "none",
            background: "var(--sage-500)",
            color: "white",
            borderRadius: 10,
            padding: "8px 12px",
            fontWeight: 800,
            fontSize: 12,
            fontFamily: "inherit",
            cursor: "pointer",
          }}
        >
          アプリを開く
        </button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${boardSize}, 1fr)`,
          gridTemplateRows: `repeat(${boardSize}, 1fr)`,
          gap: boardSize >= 5 ? 4 : 8,
          flex: 1,
          minHeight: 240,
        }}
      >
        {habits.map((habit, i) => (
          <BingoCell
            key={i}
            index={i}
            cell={habit}
            stampDate={shown[i] ?? null}
            onReachLine={false}
            animating={false}
            onClick={() => onToggle(i)}
            compact
            isFree={freeSpace && freeIdx != null && i === freeIdx}
          />
        ))}
      </div>
    </div>
  );
}
