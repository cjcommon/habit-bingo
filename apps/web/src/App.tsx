import { useEffect, useMemo, useRef, useState } from "react";

/* ─── Types & Constants ─────────────────────────────────────────── */

type Screen = "home" | "settings" | "edit";
type HabitPeriod = "daily" | "weekly" | "monthly";
type CellStamps = Record<number, string>;
type HabitsByPeriod = Record<HabitPeriod, string[]>;
type StampsByPeriod = Record<HabitPeriod, CellStamps>;

const PERIODS: HabitPeriod[] = ["daily", "weekly", "monthly"];

const PERIOD_LABEL: Record<HabitPeriod, string> = {
  daily: "デイリー",
  weekly: "ウィークリー",
  monthly: "マンスリー",
};

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const DEFAULT_HABITS: HabitsByPeriod = {
  daily: [
    "読書15分",
    "散歩",
    "筋トレ",
    "早起き",
    "水を飲む",
    "勉強",
    "片付け",
    "瞑想",
    "日記",
  ],
  weekly: [
    "週末レビュー",
    "部屋掃除",
    "買い出し",
    "運動3回",
    "友人連絡",
    "読書1冊",
    "料理挑戦",
    "デジタル断食",
    "振り返り",
  ],
  monthly: [
    "健康診断",
    "貯金確認",
    "目標見直し",
    "大掃除",
    "スキル学習",
    "旅行計画",
    "人間関係",
    "趣味深化",
    "感謝リスト",
  ],
};

const TEMPLATES: Record<string, Record<HabitPeriod, string[]>> = {
  勉強: {
    daily: [
      "読書",
      "単語",
      "復習",
      "問題集",
      "ノート整理",
      "動画学習",
      "休憩",
      "計画確認",
      "日記",
    ],
    weekly: [
      "模試1回",
      "ノート見直し",
      "弱点まとめ",
      "図書館",
      "暗記チェック",
      "演習セット",
      "先生質問",
      "学習計画",
      "振り返り",
    ],
    monthly: [
      "資格試験",
      "参考書1冊",
      "模試結果分析",
      "学習目標更新",
      "ポートフォリオ",
      "発表準備",
      "読書5冊",
      "スキル棚卸し",
      "次月計画",
    ],
  },
  運動: {
    daily: [
      "散歩",
      "筋トレ",
      "ストレッチ",
      "姿勢",
      "水",
      "睡眠",
      "スクワット",
      "体幹",
      "クールダウン",
    ],
    weekly: [
      "ラン5km",
      "筋トレ3回",
      "ヨガ",
      "ストレッチ長め",
      "体重記録",
      "休息日",
      "ボール運動",
      "体組成",
      "振り返り",
    ],
    monthly: [
      "大会エントリー",
      "体力測定",
      "ギア点検",
      "メニュー刷新",
      "記録更新",
      "休養計画",
      "食事見直し",
      "仲間と練習",
      "次月目標",
    ],
  },
  生活: {
    daily: [
      "早起き",
      "料理",
      "片付け",
      "水を飲む",
      "良い睡眠",
      "入浴",
      "日記",
      "感謝",
      "節約",
    ],
    weekly: [
      "買い出し",
      "洗濯まとめ",
      "冷蔵庫整理",
      "家計記録",
      "連絡返事",
      "部屋掃除",
      "献立決め",
      "デジタル整理",
      "振り返り",
    ],
    monthly: [
      "大掃除",
      "家計見直し",
      "不要品処分",
      "保険確認",
      "旅行計画",
      "人付き合い",
      "趣味の日",
      "目標確認",
      "感謝リスト",
    ],
  },
};

const STAMP_ROTS = [-3, 2, -4, 3, 0, -3, 4, -2, 3];

const HABIT_COLORS = [
  "#e8714a",
  "#6aaa8a",
  "#5a9ea0",
  "#c8a55a",
  "#7ab0d0",
  "#9a8acd",
  "#cd7a9a",
  "#7acdb0",
  "#8aad5a",
];

const DAY_ABBR = ["日", "月", "火", "水", "木", "金", "土"];

const EMPTY_STAMPS: StampsByPeriod = {
  daily: {},
  weekly: { 0: "2026-08-11", 2: "2026-08-11", 4: "2026-08-11" },
  monthly: { 1: "2026-08-01", 4: "2026-08-01", 7: "2026-08-01", 8: "2026-08-01" },
};

/* ─── Helpers ─────────────────────────────────────────────────── */

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekStartKey(d = new Date()): string {
  const copy = new Date(d);
  const day = copy.getDay();
  copy.setDate(copy.getDate() - day);
  return dateKey(copy);
}

function monthStartKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function stampKeyForPeriod(period: HabitPeriod): string {
  if (period === "daily") return todayKey();
  if (period === "weekly") return weekStartKey();
  return monthStartKey();
}

function fmtStampDate(iso: string): string {
  const [, m, dm] = iso.split("-");
  return `${+m}/${+dm}`;
}

function fmtMonthJp(year: number, month: number): string {
  return `${year}年${month + 1}月`;
}

function completedLines(stamps: CellStamps): number[][] {
  return LINES.filter((line) => line.every((i) => i in stamps));
}

function reachLines(stamps: CellStamps): number[][] {
  return LINES.filter((line) => {
    const hit = line.filter((i) => i in stamps).length;
    return hit === line.length - 1;
  });
}

function buildCalStamps(): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  const base = new Date();
  const patterns = [
    [0, 1, 5],
    [2, 6, 7],
    [0, 3, 5, 8],
    [1, 4, 6],
    [0, 2, 4, 7, 8],
    [1, 3, 5],
    [0, 6, 8],
    [2, 3, 7],
    [1, 4, 5, 8],
    [0, 3, 6],
    [2, 5, 7],
    [0, 1, 3, 8],
    [4, 6],
    [1, 2, 5, 7],
    [0, 3, 4, 6, 8],
  ];
  for (let i = 0; i < 18; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    out[dateKey(d)] = patterns[i % patterns.length];
  }
  return out;
}

const CAL_STAMPS = buildCalStamps();

/* ─── Icons ─────────────────────────────────────────────────── */

function IconGear({ size = 22, color = "#7a9182" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3" stroke={color} strokeWidth="1.8" />
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconChevL({ color = "#4e8f70", size = 20 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path d="M13 4l-6 6 6 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconChevR({ color = "#4e8f70", size = 20 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <path d="M7 4l6 6-6 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─── Bingo Cell ─────────────────────────────────────────────── */

function BingoCell({
  index,
  habit,
  stampDate,
  onReachLine,
  animating,
  onClick,
  compact,
}: {
  index: number;
  habit: string;
  stampDate: string | null;
  onReachLine: boolean;
  animating: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const rot = STAMP_ROTS[index];
  const stamped = stampDate !== null;

  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        background:
          onReachLine && !stamped
            ? "linear-gradient(135deg, #f0f9f4, #e4f4ea)"
            : "#ffffff",
        border: `1.5px solid ${onReachLine && !stamped ? "#8ec4a8" : "#d4e8dc"}`,
        borderRadius: compact ? 10 : 14,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        userSelect: "none",
        minHeight: 0,
      }}
    >
      {onReachLine && !stamped && (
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
          color: stamped ? "rgba(37,48,40,0.28)" : "#3d5046",
          textAlign: "center",
          lineHeight: 1.3,
          padding: "2px 4px",
          wordBreak: "break-all",
          zIndex: 1,
        }}
      >
        {habit}
      </span>
      {stamped && (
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
              background: "rgba(232,113,74,0.82)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              zIndex: 2,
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
            {habit}
          </span>
          <span
            style={{
              fontSize: 9,
              fontWeight: 600,
              color: "rgba(255,255,255,0.7)",
              transform: `rotate(${-rot}deg)`,
            }}
          >
            {fmtStampDate(stampDate!)}
          </span>
        </div>
      )}
    </div>
  );
}

/* ─── Period Tabs ────────────────────────────────────────────── */

function PeriodTabs({
  active,
  onChange,
}: {
  active: HabitPeriod;
  onChange: (p: HabitPeriod) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        padding: 3,
        background: "#e5f0ea",
        borderRadius: 12,
        flexShrink: 0,
      }}
    >
      {PERIODS.map((period) => {
        const on = active === period;
        return (
          <button
            key={period}
            type="button"
            onClick={() => onChange(period)}
            style={{
              flex: 1,
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 11,
              fontWeight: 800,
              padding: "8px 4px",
              borderRadius: 9,
              background: on ? "#ffffff" : "transparent",
              color: on ? "#3c7259" : "#7a9182",
              boxShadow: on ? "0 1px 4px rgba(60,114,89,0.12)" : "none",
              transition: "all 0.15s",
            }}
          >
            {PERIOD_LABEL[period]}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Compact Calendar (top half) ────────────────────────────── */

function CompactCalendar({
  year,
  month,
  onPrev,
  onNext,
  onDaySelect,
  selectedDay,
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
}) {
  const today = todayKey();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  function mkKey(day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: "0 10px 6px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "2px 0 6px",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onPrev}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 6,
            display: "flex",
          }}
        >
          <IconChevL size={18} />
        </button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: "#253028" }}>
            {fmtMonthJp(year, month)}
          </div>
        </div>
        <button
          type="button"
          onClick={onNext}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 6,
            display: "flex",
          }}
        >
          <IconChevR size={18} />
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          paddingBottom: 4,
          flexShrink: 0,
        }}
      >
        {DAY_ABBR.map((d, i) => (
          <div
            key={d}
            style={{
              textAlign: "center",
              fontSize: 10,
              fontWeight: 700,
              color: i === 0 ? "#e07070" : i === 6 ? "#7090e0" : "#a8bfb4",
            }}
          >
            {d}
          </div>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gridTemplateRows: `repeat(${cells.length / 7}, 1fr)`,
          gap: 1,
        }}
      >
        {cells.map((day, ci) => {
          if (!day) return <div key={`e${ci}`} />;
          const key = mkKey(day);
          const indices = CAL_STAMPS[key] ?? [];
          const isToday = key === today;
          const isSelected = key === selectedDay;
          const hasData = indices.length > 0;
          const colIdx = ci % 7;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onDaySelect(key)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                minHeight: 0,
                background: isSelected
                  ? "rgba(106,170,138,0.16)"
                  : isToday
                    ? "rgba(106,170,138,0.08)"
                    : "transparent",
                border: isSelected || isToday ? "1.5px solid #6aaa8a" : "1.5px solid transparent",
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "inherit",
                padding: 0,
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: isToday || isSelected ? 800 : hasData ? 700 : 500,
                  lineHeight: 1,
                  color: isToday || isSelected
                    ? "#3c7259"
                    : colIdx === 0
                      ? "#e07070"
                      : colIdx === 6
                        ? "#7090e0"
                        : hasData
                          ? "#253028"
                          : "#a8bfb4",
                }}
              >
                {day}
              </span>
              <div style={{ display: "flex", gap: 2, height: 5, alignItems: "center" }}>
                {hasData
                  ? indices.slice(0, 3).map((idx, di) => (
                      <div
                        key={di}
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: "50%",
                          background: HABIT_COLORS[idx % HABIT_COLORS.length],
                        }}
                      />
                    ))
                  : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Bingo Panel (bottom half) ──────────────────────────────── */

function BingoPanel({
  period,
  onPeriodChange,
  habits,
  stamps,
  onToggleStamp,
  onEdit,
  animatingCell,
}: {
  period: HabitPeriod;
  onPeriodChange: (p: HabitPeriod) => void;
  habits: string[];
  stamps: CellStamps;
  onToggleStamp: (i: number) => void;
  onEdit: () => void;
  animatingCell: number | null;
}) {
  const done = Object.keys(stamps).length;
  const compLines = useMemo(() => completedLines(stamps), [stamps]);
  const rLines = useMemo(() => reachLines(stamps), [stamps]);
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
        padding: "8px 12px 10px",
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
          <span style={{ fontSize: 11, color: "#b0c8bb", fontWeight: 600 }}>/ 9 マス</span>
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
            width: `${(done / 9) * 100}%`,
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
          gridTemplateColumns: "repeat(3, 1fr)",
          gridTemplateRows: "repeat(3, 1fr)",
          gap: 6,
        }}
      >
        {habits.map((habit, i) => (
          <BingoCell
            key={`${period}-${i}`}
            index={i}
            habit={habit}
            stampDate={stamps[i] ?? null}
            onReachLine={reachCells.has(i)}
            animating={animatingCell === i}
            onClick={() => onToggleStamp(i)}
            compact
          />
        ))}
      </div>

      <div style={{ textAlign: "center", paddingTop: 8, flexShrink: 0 }}>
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
          }}
        >
          {PERIOD_LABEL[period]}のマスを編集
        </button>
      </div>
    </div>
  );
}

/* ─── Home (calendar top + bingo bottom) ─────────────────────── */

function HomeScreen({
  habitsByPeriod,
  stampsByPeriod,
  setStampsByPeriod,
  period,
  setPeriod,
  onGear,
  onEdit,
  onDaySelect,
  selectedDay,
  celeb,
  setCeleb,
}: {
  habitsByPeriod: HabitsByPeriod;
  stampsByPeriod: StampsByPeriod;
  setStampsByPeriod: React.Dispatch<React.SetStateAction<StampsByPeriod>>;
  period: HabitPeriod;
  setPeriod: (p: HabitPeriod) => void;
  onGear: () => void;
  onEdit: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  celeb: { line: number[]; count: number } | null;
  setCeleb: (v: { line: number[]; count: number } | null) => void;
}) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [animatingCell, setAnimatingCell] = useState<number | null>(null);
  const prevLinesRef = useRef(Object.keys(stampsByPeriod[period]).length ? completedLines(stampsByPeriod[period]).length : 0);

  useEffect(() => {
    prevLinesRef.current = completedLines(stampsByPeriod[period]).length;
  }, [period, stampsByPeriod]);

  const now = new Date();

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else setMonth((m) => m + 1);
  }

  function handleToggle(i: number) {
    setStampsByPeriod((prev) => {
      const current = { ...prev[period] };
      if (i in current) {
        delete current[i];
      } else {
        current[i] = stampKeyForPeriod(period);
        setAnimatingCell(i);
        setTimeout(() => setAnimatingCell(null), 450);
      }
      const lines = completedLines(current);
      if (lines.length > prevLinesRef.current) {
        const newLine = lines[prevLinesRef.current] ?? lines[0];
        setCeleb({ line: newLine, count: lines.length });
      }
      prevLinesRef.current = lines.length;
      return { ...prev, [period]: current };
    });
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
      <div
        style={{
          height: 50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          background: "rgba(255,255,255,0.95)",
          borderBottom: "1px solid #c5ddd0",
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 800, color: "#253028", minWidth: 72 }}>
          {fmtMonthJp(now.getFullYear(), now.getMonth())}
        </div>
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              background: "linear-gradient(140deg, #6aaa8a, #3c7259)",
              borderRadius: 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <rect x="1" y="1" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="7" y="1" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="1" y="7" width="4" height="4" rx="1" fill="rgba(255,255,255,0.9)" />
              <rect x="7" y="7" width="4" height="4" rx="1" fill="#e8714a" />
            </svg>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#7a9182" }}>習慣ビンゴ</span>
        </div>
        <button
          type="button"
          onClick={onGear}
          style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex" }}
        >
          <IconGear />
        </button>
      </div>

      {/* Top half: calendar */}
      <div style={{ flex: "1 1 50%", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <CompactCalendar
          year={year}
          month={month}
          onPrev={prevMonth}
          onNext={nextMonth}
          onDaySelect={onDaySelect}
          selectedDay={selectedDay}
        />
      </div>

      {/* Bottom half: bingo */}
      <div style={{ flex: "1 1 50%", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <BingoPanel
          period={period}
          onPeriodChange={setPeriod}
          habits={habitsByPeriod[period]}
          stamps={stampsByPeriod[period]}
          onToggleStamp={handleToggle}
          onEdit={onEdit}
          animatingCell={animatingCell}
        />
      </div>

      {celeb && (
        <BingoCelebration
          completedLine={celeb.line}
          stampedSet={new Set(Object.keys(stampsByPeriod[period]).map(Number))}
          lineCount={celeb.count}
          onCalendar={() => setCeleb(null)}
          onDismiss={() => setCeleb(null)}
        />
      )}
    </div>
  );
}

/* ─── Day detail ─────────────────────────────────────────────── */

function DayDetailSheet({
  dayKey: dk,
  habits,
  onClose,
}: {
  dayKey: string;
  habits: string[];
  onClose: () => void;
}) {
  const initial = CAL_STAMPS[dk] ?? [];
  const [indices, setIndices] = useState<number[]>(initial);
  const [, m, d] = dk.split("-");
  const weekDay = DAY_ABBR[new Date(dk).getDay()];

  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 50,
        background: "rgba(28,40,32,0.4)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      <div
        className="sheet-enter"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          background: "#fff",
          borderRadius: "20px 20px 0 0",
          padding: "10px 20px 28px",
          maxHeight: "55%",
          overflowY: "auto",
        }}
      >
        <div style={{ width: 36, height: 4, borderRadius: 99, background: "#d5e5db", margin: "0 auto 14px" }} />
        <div style={{ fontSize: 17, fontWeight: 800, color: "#253028", marginBottom: 12 }}>
          {+m}月{+d}日（{weekDay}）
        </div>
        {indices.length === 0 ? (
          <div style={{ fontSize: 13, color: "#b0c8bb", padding: "8px 0 16px" }}>
            この日の記録はまだありません
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {indices.map((idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 0",
                  borderBottom: "1px solid #eef5f1",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: HABIT_COLORS[idx % HABIT_COLORS.length],
                  }}
                />
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: "#253028" }}>
                  {habits[idx] ?? `習慣${idx + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => setIndices((prev) => prev.filter((i) => i !== idx))}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#e8714a",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  取り消す
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Edit cells ─────────────────────────────────────────────── */

function EditCellsScreen({
  period,
  habits,
  onSave,
  onCancel,
}: {
  period: HabitPeriod;
  habits: string[];
  onSave: (h: string[]) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<string[]>([...habits]);
  const [showTpl, setShowTpl] = useState(false);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div
        style={{
          height: 54,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 6px 0 4px",
          background: "rgba(255,255,255,0.96)",
          borderBottom: "1px solid #c5ddd0",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onCancel}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 700,
            color: "#4e8f70",
            fontFamily: "inherit",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          <IconChevL size={18} /> 戻る
        </button>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#253028" }}>
          {PERIOD_LABEL[period]}を編集
        </span>
        <button
          type="button"
          onClick={() => onSave(draft)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 800,
            color: "#4e8f70",
            fontFamily: "inherit",
            padding: "10px 12px",
          }}
        >
          保存
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", background: "white" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #eef5f1" }}>
          <button
            type="button"
            onClick={() => setShowTpl((v) => !v)}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: 12,
              border: "1.5px solid #c5ddd0",
              background: "#f7fbf8",
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: 13,
              color: "#4e8f70",
              cursor: "pointer",
            }}
          >
            テンプレートを使う
          </button>
          {showTpl && (
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {Object.keys(TEMPLATES).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setDraft([...TEMPLATES[name][period]]);
                    setShowTpl(false);
                  }}
                  style={{
                    flex: 1,
                    padding: "10px 0",
                    borderRadius: 10,
                    border: "none",
                    background: "#e8f5ed",
                    color: "#3c7259",
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>

        {draft.map((name, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              height: 52,
              padding: "0 16px",
              gap: 12,
              borderBottom: "1px solid #f2f8f4",
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 800, color: "#c5ddd0", width: 14 }}>{i + 1}</span>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: HABIT_COLORS[i % HABIT_COLORS.length],
              }}
            />
            <input
              value={name}
              maxLength={8}
              placeholder="習慣名"
              onChange={(e) => {
                const next = [...draft];
                next[i] = e.target.value;
                setDraft(next);
              }}
              style={{
                flex: 1,
                border: "none",
                outline: "none",
                fontSize: 15,
                fontWeight: 700,
                color: "#253028",
                fontFamily: "inherit",
                background: "transparent",
              }}
            />
          </div>
        ))}
        <div style={{ padding: "14px 16px", fontSize: 11, color: "#a8bfb4", fontWeight: 600 }}>
          マスを変えても、他の期間のビンゴや過去のカレンダー記録は残ります。
        </div>
      </div>
    </div>
  );
}

/* ─── Settings ───────────────────────────────────────────────── */

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      style={{
        width: 46,
        height: 28,
        borderRadius: 99,
        border: "none",
        background: on ? "#6aaa8a" : "#d5e5db",
        position: "relative",
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 3,
          left: on ? 21 : 3,
          width: 22,
          height: 22,
          borderRadius: "50%",
          background: "white",
          transition: "left 0.15s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
        }}
      />
    </button>
  );
}

function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [monthlyReset, setMonthlyReset] = useState(true);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div
        style={{
          height: 54,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 6px 0 4px",
          background: "rgba(255,255,255,0.96)",
          borderBottom: "1px solid #c5ddd0",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 700,
            color: "#4e8f70",
            fontFamily: "inherit",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          <IconChevL size={18} /> 戻る
        </button>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#253028" }}>設定</span>
        <div style={{ width: 60 }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          動作
        </div>
        <div
          style={{
            background: "white",
            display: "flex",
            alignItems: "center",
            padding: "14px 20px",
            gap: 14,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>月初リセット</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              マンスリー盤を毎月リセット
            </div>
          </div>
          <Toggle on={monthlyReset} onToggle={() => setMonthlyReset((v) => !v)} />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 20px",
            fontSize: 13,
            color: "#a8bfb4",
            fontWeight: 600,
          }}
        >
          <span>バージョン</span>
          <span>1.0.0</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Celebration ────────────────────────────────────────────── */

const CONFETTI = [
  { left: "6%", color: "#e8714a", w: 8, h: 5, delay: "0s", dur: "2.0s", cw: true },
  { left: "24%", color: "#e8714a", w: 9, h: 4, delay: "0.22s", dur: "2.2s", cw: true },
  { left: "44%", color: "#6aaa8a", w: 5, h: 7, delay: "0.05s", dur: "1.95s", cw: false },
  { left: "64%", color: "#e8714a", w: 7, h: 4, delay: "0.18s", dur: "1.75s", cw: true },
  { left: "84%", color: "#9dc8b0", w: 5, h: 5, delay: "0.15s", dur: "1.9s", cw: false },
  { left: "34%", color: "#6aaa8a", w: 6, h: 4, delay: "0.32s", dur: "2.1s", cw: true },
  { left: "74%", color: "#e8714a", w: 5, h: 6, delay: "0s", dur: "2.3s", cw: false },
];

function cellCenter(idx: number): { x: number; y: number } {
  return { x: (idx % 3) * 59 + 25, y: Math.floor(idx / 3) * 59 + 25 };
}

function lineGeometry(line: number[]) {
  const a = cellCenter(line[0]);
  const b = cellCenter(line[line.length - 1]);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = len ? dx / len : 0;
  const uy = len ? dy / len : 0;
  return {
    x1: a.x - ux * 10,
    y1: a.y - uy * 10,
    x2: b.x + ux * 10,
    y2: b.y + uy * 10,
    len: len + 20,
  };
}

function BingoCelebration({
  completedLine,
  stampedSet,
  lineCount,
  onCalendar,
  onDismiss,
}: {
  completedLine: number[];
  stampedSet: Set<number>;
  lineCount: number;
  onCalendar: () => void;
  onDismiss: () => void;
}) {
  const geo = lineGeometry(completedLine);
  const [lineOffset, setLineOffset] = useState(geo.len);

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
        <svg width="168" height="168" viewBox="0 0 168 168" style={{ marginBottom: 24 }}>
          {Array.from({ length: 9 }, (_, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const onLine = completedLine.includes(i);
            return (
              <rect
                key={i}
                x={col * 59}
                y={row * 59}
                width={50}
                height={50}
                rx={10}
                fill={onLine ? "rgba(106,170,138,0.18)" : "rgba(255,255,255,0.08)"}
                stroke={onLine ? "rgba(106,170,138,0.4)" : "rgba(255,255,255,0.12)"}
              />
            );
          })}
          {Array.from({ length: 9 }, (_, i) => {
            if (!stampedSet.has(i)) return null;
            const { x, y } = cellCenter(i);
            return <circle key={i} cx={x} cy={y} r={19} fill="#e8714a" />;
          })}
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

/* ─── App Root ───────────────────────────────────────────────── */

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [period, setPeriod] = useState<HabitPeriod>("daily");
  const [habitsByPeriod, setHabitsByPeriod] = useState<HabitsByPeriod>(DEFAULT_HABITS);
  const [stampsByPeriod, setStampsByPeriod] = useState<StampsByPeriod>({
    daily: EMPTY_STAMPS.daily,
    weekly: EMPTY_STAMPS.weekly,
    monthly: EMPTY_STAMPS.monthly,
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [celeb, setCeleb] = useState<{ line: number[]; count: number } | null>(null);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 430,
        height: "100%",
        minHeight: "100dvh",
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
        fontFamily: "var(--font-jp)",
        backgroundColor: "#eef6f1",
        backgroundImage: `
          radial-gradient(circle, rgba(106,170,138,0.18) 1px, transparent 1px),
          linear-gradient(175deg, #edf5f0 0%, #f4f9f5 55%, #eef6f1 100%)
        `,
        backgroundSize: "24px 24px, 100% 100%",
      }}
    >
      {screen === "home" && (
        <HomeScreen
          habitsByPeriod={habitsByPeriod}
          stampsByPeriod={stampsByPeriod}
          setStampsByPeriod={setStampsByPeriod}
          period={period}
          setPeriod={setPeriod}
          onGear={() => setScreen("settings")}
          onEdit={() => setScreen("edit")}
          onDaySelect={(d) => setSelectedDay(d)}
          selectedDay={selectedDay}
          celeb={celeb}
          setCeleb={setCeleb}
        />
      )}
      {screen === "settings" && <SettingsScreen onBack={() => setScreen("home")} />}
      {screen === "edit" && (
        <EditCellsScreen
          period={period}
          habits={habitsByPeriod[period]}
          onSave={(h) => {
            setHabitsByPeriod((prev) => ({ ...prev, [period]: h }));
            setScreen("home");
          }}
          onCancel={() => setScreen("home")}
        />
      )}
      {selectedDay && screen === "home" && (
        <DayDetailSheet
          dayKey={selectedDay}
          habits={habitsByPeriod.daily}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </div>
  );
}
