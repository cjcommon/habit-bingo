import type { DayStat } from "@habit-bingo/utils";
import { HABIT_CATEGORY_COLOR, HABIT_CATEGORY_LABEL, type HabitCategoryId } from "@habit-bingo/types";
import type { HabitCell } from "../lib/storage";
import { ScreenHeader } from "../components/ScreenHeader";

export function WeeklyReviewScreen({
  weekStats,
  habits,
  streak,
  onBack,
  onShare,
}: {
  weekStats: DayStat[];
  habits: HabitCell[];
  streak: number;
  onBack: () => void;
  onShare?: () => void;
}) {
  const active = weekStats.filter((d) => d.count >= 0);
  const rest = weekStats.filter((d) => d.count < 0).length;
  const totalStamps = active.reduce((s, d) => s + d.count, 0);
  const activeDays = active.filter((d) => d.count > 0).length;
  const avg = active.length ? totalStamps / active.length : 0;

  const catCount: Partial<Record<HabitCategoryId, number>> = {};
  for (const h of habits) {
    if (!h.category || !h.label) continue;
    catCount[h.category] = (catCount[h.category] ?? 0) + 1;
  }
  const topCats = (Object.entries(catCount) as [HabitCategoryId, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const best = active.reduce<(typeof active)[0] | null>(
    (bestDay, d) => (!bestDay || d.count > bestDay.count ? d : bestDay),
    null,
  );

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader
        title="週次レビュー"
        onBack={onBack}
        right={
          onShare ? (
            <button
              type="button"
              onClick={onShare}
              style={{
                border: "none",
                background: "none",
                color: "#4e8f70",
                fontWeight: 800,
                fontSize: 13,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            >
              共有
            </button>
          ) : undefined
        }
      />
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        <div style={{ fontSize: 13, color: "#7a9182", fontWeight: 600, marginBottom: 14, lineHeight: 1.5 }}>
          直近7日のまとめです。できたこととペースをざっと振り返りましょう。
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            marginBottom: 16,
          }}
        >
          <StatCard label="記録した日" value={`${activeDays}日`} />
          <StatCard label="スタンプ合計" value={`${totalStamps}`} />
          <StatCard label="1日平均" value={avg.toFixed(1)} />
          <StatCard label="連続" value={`${streak}日`} />
        </div>

        {rest > 0 && (
          <div style={{ fontSize: 12, color: "#a67a32", fontWeight: 700, marginBottom: 12 }}>
            お休み日: {rest}日
          </div>
        )}

        <div style={{ fontSize: 13, fontWeight: 800, color: "#253028", marginBottom: 8 }}>7日間</div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 6,
            height: 100,
            padding: "8px 6px",
            background: "white",
            borderRadius: 14,
            border: "1px solid #e4efe8",
            marginBottom: 16,
          }}
        >
          {weekStats.map((d) => {
            const restDay = d.count < 0;
            const h = restDay ? 10 : Math.max(6, (d.count / Math.max(1, best?.count ?? 1)) * 80);
            return (
              <div
                key={d.date}
                title={`${d.date}: ${restDay ? "お休み" : d.count}`}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 5,
                  background: restDay ? "#e4d0a8" : "linear-gradient(180deg, #8ec4a8, #4e8f70)",
                }}
              />
            );
          })}
        </div>

        {best && best.count > 0 && (
          <div
            style={{
              background: "white",
              borderRadius: 14,
              border: "1px solid #e4efe8",
              padding: "12px 14px",
              marginBottom: 16,
              fontSize: 13,
              fontWeight: 700,
              color: "#253028",
            }}
          >
            いちばん頑張った日: {best.date.slice(5).replace("-", "/")}（{best.count}スタンプ）
          </div>
        )}

        {topCats.length > 0 && (
          <>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#253028", marginBottom: 8 }}>
              盤のカテゴリ
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {topCats.map(([id, n]) => (
                <span
                  key={id}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 99,
                    background: "#f7fbf8",
                    border: `1.5px solid ${HABIT_CATEGORY_COLOR[id]}`,
                    color: "#253028",
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {HABIT_CATEGORY_LABEL[id]} ×{n}
                </span>
              ))}
            </div>
          </>
        )}

        <div style={{ fontSize: 12, color: "#a8bfb4", fontWeight: 600, lineHeight: 1.5 }}>
          {activeDays === 0
            ? "今週はまだ記録がありません。まずは1マスから。"
            : activeDays >= 5
              ? "いいペースです。この調子で来週も続けましょう。"
              : "少し空いた日があります。無理のないペースで大丈夫です。"}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: 14,
        border: "1px solid #e4efe8",
        padding: "12px 14px",
      }}
    >
      <div style={{ fontSize: 11, color: "#7a9182", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: "#253028", marginTop: 4 }}>{value}</div>
    </div>
  );
}
