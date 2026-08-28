import { useState } from "react";
import type { HabitPeriod } from "@habit-bingo/types";
import { BOARD_SIZE, cellCount, freeIndexFor, PERIOD_LABEL } from "@habit-bingo/types";
import type { BoardArchive } from "../lib/storage";
import { BingoCell } from "../components/BingoCell";
import { PeriodTabs } from "../components/PeriodTabs";
import { ScreenHeader } from "../components/ScreenHeader";

export function HistoryScreen({
  history,
  freeSpace,
  onBack,
  onRestore,
}: {
  history: BoardArchive[];
  freeSpace: boolean;
  onBack: () => void;
  onRestore?: (item: BoardArchive) => void;
}) {
  const [activePeriod, setActivePeriod] = useState<HabitPeriod>(
    history[0]?.period ?? "daily",
  );
  const [openId, setOpenId] = useState<string | null>(history[0]?.id ?? null);
  const periodHistory = history.filter((item) => item.period === activePeriod);
  const selected = periodHistory.find((h) => h.id === openId) ?? null;
  const selectedSize = selected?.size ?? BOARD_SIZE;
  const selectedFree = freeIndexFor(selectedSize);

  function selectPeriod(period: HabitPeriod) {
    setActivePeriod(period);
    setOpenId(history.find((item) => item.period === period)?.id ?? null);
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader title="過去の盤" onBack={onBack} />
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        {history.length === 0 ? (
          <div style={{ fontSize: 13, color: "#a8bfb4", textAlign: "center", paddingTop: 40 }}>
            リセットされた盤がここに残ります
          </div>
        ) : (
          <>
            <PeriodTabs active={activePeriod} onChange={selectPeriod} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "12px 0 16px" }}>
              {periodHistory.length === 0 && (
                <div style={{ fontSize: 13, color: "#a8bfb4", textAlign: "center", padding: "20px 0 8px" }}>
                  この期間の履歴はありません
                </div>
              )}
              {periodHistory.map((item) => {
                const size = item.size ?? BOARD_SIZE;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOpenId(item.id)}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: item.id === openId ? "1.5px solid #6aaa8a" : "1.5px solid #e4efe8",
                      background: "white",
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#253028" }}>
                      {PERIOD_LABEL[item.period]} {item.key}
                    </div>
                    <div style={{ fontSize: 11, color: "#7a9182", marginTop: 2 }}>
                      {Object.keys(item.stamps).length} / {cellCount(size)} マス（{size}×{size}）
                    </div>
                  </button>
                );
              })}
            </div>
            {selected && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${selectedSize}, 1fr)`,
                    gap: 6,
                    aspectRatio: "1",
                  }}
                >
                  {selected.habits.map((habit, i) => (
                    <BingoCell
                      key={i}
                      index={i}
                      cell={habit}
                      stampDate={selected.stamps[i] ?? null}
                      onReachLine={false}
                      animating={false}
                      onClick={() => undefined}
                      compact
                      isFree={freeSpace && selectedFree != null && i === selectedFree}
                    />
                  ))}
                </div>
                {onRestore && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `この過去の盤を現在の${PERIOD_LABEL[selected.period]}に復元しますか？現在の盤は履歴へ退避します。`,
                        )
                      ) {
                        onRestore(selected);
                      }
                    }}
                    style={{
                      marginTop: 14,
                      width: "100%",
                      padding: "12px 0",
                      border: "none",
                      borderRadius: 12,
                      background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
                      color: "white",
                      fontWeight: 800,
                      fontSize: 14,
                      fontFamily: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    この盤に戻す
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
