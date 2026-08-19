import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HabitPeriod as TypedPeriod, Settings, ThemeId } from "@habit-bingo/types";
import { calcStreak, periodKey as currentPeriodKey, todaySummaryLine } from "@habit-bingo/utils";
import {
  isReminderDue,
  msUntilReminder,
  reminderBody,
  requestNotifyPermission,
  sendReachNotification,
  sendReminderNotification,
} from "./lib/reminders";
import {
  applyTheme,
  cloneCellsAsTemplate,
  cellsFromLabels,
  DEFAULT_REMINDERS,
  DEFAULT_SETTINGS,
  EMPTY_STAMPS,
  FREE_INDEX,
  loadState,
  normalizeHabits,
  normalizeUserTemplates,
  saveState,
  withFreeStamp,
  type AppPersist,
  type BoardArchive,
  type HabitCell,
  type HabitsByPeriod,
  type StampsByPeriod,
  type UserTemplate,
} from "./lib/storage";
import { useAuthSync } from "./lib/useAuthSync";

/* ─── Types & Constants ─────────────────────────────────────────── */

type Screen = "home" | "settings" | "edit" | "history";
type HabitPeriod = TypedPeriod;
type CellStamps = Record<number, string>;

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
  daily: cellsFromLabels([
    "読書15分",
    "散歩",
    "筋トレ",
    "早起き",
    "水を飲む",
    "勉強",
    "片付け",
    "瞑想",
    "日記",
  ]),
  weekly: cellsFromLabels([
    "週末レビュー",
    "部屋掃除",
    "買い出し",
    "運動3回",
    "友人連絡",
    "読書1冊",
    "料理挑戦",
    "デジタル断食",
    "振り返り",
  ]),
  monthly: cellsFromLabels([
    "健康診断",
    "貯金確認",
    "目標見直し",
    "大掃除",
    "スキル学習",
    "旅行計画",
    "人間関係",
    "趣味深化",
    "感謝リスト",
  ]),
};

const THEME_OPTIONS: { id: ThemeId; label: string; color: string }[] = [
  { id: "sage", label: "セージ", color: "#3c7259" },
  { id: "coral", label: "コーラル", color: "#c85834" },
  { id: "ocean", label: "オーシャン", color: "#1f5f7c" },
  { id: "lavender", label: "ラベンダー", color: "#5a4184" },
  { id: "autumn", label: "オータム", color: "#7c5a22" },
];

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

const RESET_COPY: Record<HabitPeriod, { title: string; sub: string }> = {
  daily: { title: "新しい1日", sub: "デイリーの盤がリセットされました" },
  weekly: { title: "新しい1週間", sub: "ウィークリーの盤がリセットされました" },
  monthly: { title: "新しい1ヶ月", sub: "マンスリーの盤がリセットされました" },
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

function visibleStamps(
  stamps: CellStamps,
  freeSpace: boolean,
  period: HabitPeriod,
): CellStamps {
  return withFreeStamp(stamps, freeSpace, stampKeyForPeriod(period));
}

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
  cell,
  stampDate,
  onReachLine,
  animating,
  onClick,
  compact,
  isFree,
}: {
  index: number;
  cell: HabitCell;
  stampDate: string | null;
  onReachLine: boolean;
  animating: boolean;
  onClick: () => void;
  compact?: boolean;
  isFree?: boolean;
}) {
  const rot = STAMP_ROTS[index];
  const stamped = stampDate !== null || Boolean(isFree);
  const habit = isFree ? "FREE" : cell.label;

  return (
    <div
      onClick={isFree ? undefined : onClick}
      style={{
        position: "relative",
        background:
          isFree
            ? "linear-gradient(135deg, #6aaa8a, #3c7259)"
            : onReachLine && !stamped
              ? "linear-gradient(135deg, #f0f9f4, #e4f4ea)"
              : "#ffffff",
        border: `1.5px solid ${
          isFree ? "#3c7259" : onReachLine && !stamped ? "#8ec4a8" : "#d4e8dc"
        }`,
        borderRadius: compact ? 10 : 14,
        cursor: isFree ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        userSelect: "none",
        minHeight: 0,
      }}
    >
      {onReachLine && !stamped && !isFree && (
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
        {!isFree && cell.note && !stamped && (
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
  dailyLog,
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  dailyLog: Record<string, number[]>;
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
          const indices = dailyLog[key] ?? [];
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
  onHistory,
  animatingCell,
  freeSpace,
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
}) {
  const shown = visibleStamps(stamps, freeSpace, period);
  const done = Object.keys(shown).length;
  const compLines = useMemo(() => completedLines(shown), [shown]);
  const rLines = useMemo(() => reachLines(shown), [shown]);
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
            cell={habit}
            stampDate={shown[i] ?? null}
            onReachLine={reachCells.has(i)}
            animating={animatingCell === i}
            onClick={() => onToggleStamp(i)}
            compact
            isFree={freeSpace && i === FREE_INDEX}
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
        <button
          type="button"
          onClick={onHistory}
          style={{
            marginLeft: 16,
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
          過去の盤
        </button>
      </div>
    </div>
  );
}

/* ─── Home (calendar top + bingo bottom) ─────────────────────── */

function HomeScreen({
  habitsByPeriod,
  setHabitsByPeriod,
  stampsByPeriod,
  setStampsByPeriod,
  dailyLog,
  setDailyLog,
  period,
  setPeriod,
  onGear,
  onEdit,
  onHistory,
  onDaySelect,
  selectedDay,
  celeb,
  setCeleb,
  streak,
  summary,
  reminderBanner,
  resetPeriod,
  onDismissReset,
  freeSpace,
  reachNotify,
}: {
  habitsByPeriod: HabitsByPeriod;
  setHabitsByPeriod: React.Dispatch<React.SetStateAction<HabitsByPeriod>>;
  stampsByPeriod: StampsByPeriod;
  setStampsByPeriod: React.Dispatch<React.SetStateAction<StampsByPeriod>>;
  dailyLog: Record<string, number[]>;
  setDailyLog: React.Dispatch<React.SetStateAction<Record<string, number[]>>>;
  period: HabitPeriod;
  setPeriod: (p: HabitPeriod) => void;
  onGear: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onDaySelect: (day: string) => void;
  selectedDay: string | null;
  celeb: { line: number[]; count: number } | null;
  setCeleb: (v: { line: number[]; count: number } | null) => void;
  streak: number;
  summary: string;
  reminderBanner: string | null;
  resetPeriod: HabitPeriod | null;
  onDismissReset: () => void;
  freeSpace: boolean;
  reachNotify: boolean;
}) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [animatingCell, setAnimatingCell] = useState<number | null>(null);
  const prevLinesRef = useRef(
    completedLines(visibleStamps(stampsByPeriod[period], freeSpace, period)).length,
  );
  const prevReachRef = useRef(
    reachLines(visibleStamps(stampsByPeriod[period], freeSpace, period)).length,
  );

  useEffect(() => {
    const shown = visibleStamps(stampsByPeriod[period], freeSpace, period);
    prevLinesRef.current = completedLines(shown).length;
    prevReachRef.current = reachLines(shown).length;
  }, [period, stampsByPeriod, freeSpace]);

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
    if (freeSpace && i === FREE_INDEX) return;
    const cell = habitsByPeriod[period][i];
    const currentlyOn = i in stampsByPeriod[period];
    const goal = cell?.goal ?? 0;
    const times = cell?.times ?? 0;

    let nextOn = currentlyOn;
    let nextTimes = times;
    if (!currentlyOn) {
      nextOn = true;
      nextTimes = 1;
    } else if (goal > 0 && times < goal) {
      nextTimes = times + 1;
      nextOn = true;
    } else {
      nextOn = false;
      nextTimes = 0;
    }

    setHabitsByPeriod((prev) => {
      const list = [...prev[period]];
      const current = list[i];
      if (!current) return prev;
      list[i] = { ...current, times: nextTimes };
      return { ...prev, [period]: list };
    });

    setStampsByPeriod((prev) => {
      const current = { ...prev[period] };
      if (nextOn) {
        current[i] = stampKeyForPeriod(period);
        setAnimatingCell(i);
        setTimeout(() => setAnimatingCell(null), 450);
      } else {
        delete current[i];
      }
      const shown = visibleStamps(current, freeSpace, period);
      const lines = completedLines(shown);
      if (lines.length > prevLinesRef.current) {
        const newLine = lines[prevLinesRef.current] ?? lines[0];
        setCeleb({ line: newLine, count: lines.length });
      }
      const reaches = reachLines(shown);
      if (reachNotify && reaches.length > prevReachRef.current && lines.length === prevLinesRef.current) {
        sendReachNotification(period, reaches.length);
      }
      prevLinesRef.current = lines.length;
      prevReachRef.current = reaches.length;
      return { ...prev, [period]: current };
    });

    if (period === "daily") {
      const today = todayKey();
      setDailyLog((prev) => {
        const current = new Set(prev[today] ?? []);
        if (nextOn) current.add(i);
        else current.delete(i);
        if (freeSpace) current.add(FREE_INDEX);
        const next = { ...prev };
        if (current.size === 0) delete next[today];
        else next[today] = [...current].sort((a, b) => a - b);
        return next;
      });
    }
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

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px",
          background: "rgba(255,255,255,0.88)",
          borderBottom: "1px solid #e4efe8",
          flexShrink: 0,
          fontSize: 12,
          fontWeight: 700,
          color: "#3d5046",
        }}
      >
        <span style={{ color: streak > 0 ? "#e8714a" : "#7a9182" }}>
          {streak > 0 ? `${streak}日連続` : "連続記録なし"}
        </span>
        <span style={{ color: "#c5ddd0" }}>·</span>
        <span style={{ flex: 1 }}>{summary}</span>
      </div>

      {reminderBanner && (
        <div
          style={{
            margin: "8px 12px 0",
            padding: "8px 12px",
            borderRadius: 10,
            background: "#fff4ef",
            border: "1px solid #f5c7b6",
            color: "#c85834",
            fontSize: 12,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {reminderBanner}
        </div>
      )}

      {/* Top half: calendar */}
      <div style={{ flex: "1 1 50%", minHeight: 0, display: "flex", flexDirection: "column" }}>
        <CompactCalendar
          year={year}
          month={month}
          onPrev={prevMonth}
          onNext={nextMonth}
          onDaySelect={onDaySelect}
          selectedDay={selectedDay}
          dailyLog={dailyLog}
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
          onHistory={onHistory}
          animatingCell={animatingCell}
          freeSpace={freeSpace}
        />
      </div>

      {resetPeriod && (
        <PeriodResetOverlay period={resetPeriod} onDismiss={onDismissReset} />
      )}

      {celeb && (
        <BingoCelebration
          completedLine={celeb.line}
          stampedSet={new Set(Object.keys(visibleStamps(stampsByPeriod[period], freeSpace, period)).map(Number))}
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
  indices,
  onRemove,
  onClose,
}: {
  dayKey: string;
  habits: HabitCell[];
  indices: number[];
  onRemove: (idx: number) => void;
  onClose: () => void;
}) {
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
                  {habits[idx]?.label ?? `習慣${idx + 1}`}
                  {habits[idx]?.note ? (
                    <span style={{ display: "block", fontSize: 11, color: "#7a9182", fontWeight: 600 }}>
                      {habits[idx].note}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(idx)}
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
  freeSpace,
  userTemplates,
  onSaveTemplate,
  onDeleteTemplate,
}: {
  period: HabitPeriod;
  habits: HabitCell[];
  onSave: (h: HabitCell[]) => void;
  onCancel: () => void;
  freeSpace: boolean;
  userTemplates: UserTemplate[];
  onSaveTemplate: (name: string, cells: HabitCell[]) => void;
  onDeleteTemplate: (id: string) => void;
}) {
  const [draft, setDraft] = useState<HabitCell[]>(habits.map((h) => ({ ...h })));
  const [showTpl, setShowTpl] = useState(false);
  const [naming, setNaming] = useState(false);
  const [tplName, setTplName] = useState("");

  function patch(i: number, next: Partial<HabitCell>) {
    setDraft((prev) => {
      const copy = [...prev];
      copy[i] = { ...copy[i], ...next };
      return copy;
    });
  }

  function applyCells(cells: HabitCell[]) {
    setDraft(cloneCellsAsTemplate(cells));
    setShowTpl(false);
    setNaming(false);
  }

  function commitNewTemplate() {
    const name = tplName.trim();
    if (!name) {
      window.alert("テンプレート名を入力してください。");
      return;
    }
    onSaveTemplate(name, draft);
    setTplName("");
    setNaming(false);
  }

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
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>プリセット</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {Object.keys(TEMPLATES).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => applyCells(cellsFromLabels([...TEMPLATES[name][period]]))}
                    style={{
                      flex: "1 1 30%",
                      minWidth: 72,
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
              <div style={{ fontSize: 11, fontWeight: 800, color: "#a8bfb4", marginTop: 4 }}>
                マイテンプレート
              </div>
              {userTemplates.length === 0 ? (
                <div style={{ fontSize: 12, color: "#a8bfb4", fontWeight: 600 }}>
                  まだありません。下のマスを編集して保存できます。
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {userTemplates.map((tpl) => (
                    <div key={tpl.id} style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => applyCells(tpl.cells)}
                        style={{
                          flex: 1,
                          textAlign: "left",
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: "1.5px solid #c5ddd0",
                          background: "#f7fbf8",
                          color: "#3c7259",
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        {tpl.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`「${tpl.name}」を削除しますか？`)) {
                            onDeleteTemplate(tpl.id);
                          }
                        }}
                        aria-label={`${tpl.name}を削除`}
                        style={{
                          width: 40,
                          borderRadius: 10,
                          border: "1.5px solid #f0cfc4",
                          background: "#fdf4f0",
                          color: "#c85834",
                          fontWeight: 800,
                          fontSize: 16,
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {naming ? (
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input
                    value={tplName}
                    maxLength={16}
                    autoFocus
                    placeholder="名前（例: 朝ルーティン）"
                    onChange={(e) => setTplName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitNewTemplate();
                      if (e.key === "Escape") {
                        setNaming(false);
                        setTplName("");
                      }
                    }}
                    style={{
                      flex: 1,
                      border: "1.5px solid #c5ddd0",
                      borderRadius: 10,
                      padding: "10px 12px",
                      fontSize: 13,
                      fontFamily: "inherit",
                      fontWeight: 700,
                      color: "#253028",
                    }}
                  />
                  <button
                    type="button"
                    onClick={commitNewTemplate}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "none",
                      background: "#4e8f70",
                      color: "white",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNaming(false);
                      setTplName("");
                    }}
                    style={{
                      padding: "10px 10px",
                      borderRadius: 10,
                      border: "none",
                      background: "#eef6f1",
                      color: "#7a9182",
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    やめる
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setNaming(true)}
                  style={{
                    width: "100%",
                    padding: "10px 0",
                    borderRadius: 10,
                    border: "1.5px dashed #8ec4a8",
                    background: "white",
                    color: "#4e8f70",
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  この盤を新しいテンプレートにする
                </button>
              )}
            </div>
          )}
        </div>

        {draft.map((cell, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "10px 16px",
              gap: 6,
              borderBottom: "1px solid #f2f8f4",
              background: freeSpace && i === FREE_INDEX ? "#f4faf6" : "white",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
                value={freeSpace && i === FREE_INDEX ? "FREE" : cell.label}
                maxLength={8}
                placeholder="習慣名"
                disabled={freeSpace && i === FREE_INDEX}
                onChange={(e) => patch(i, { label: e.target.value })}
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
            {!(freeSpace && i === FREE_INDEX) && (
              <div style={{ display: "flex", gap: 8, paddingLeft: 36 }}>
                <input
                  value={cell.note}
                  maxLength={12}
                  placeholder="メモ（例: 2L）"
                  onChange={(e) => patch(i, { note: e.target.value })}
                  style={{
                    flex: 1,
                    border: "1px solid #e4efe8",
                    borderRadius: 8,
                    padding: "6px 8px",
                    fontSize: 12,
                    fontFamily: "inherit",
                    color: "#3d5046",
                  }}
                />
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={cell.goal || ""}
                  placeholder="回数"
                  onChange={(e) => patch(i, { goal: Number(e.target.value) || 0 })}
                  style={{
                    width: 72,
                    border: "1px solid #e4efe8",
                    borderRadius: 8,
                    padding: "6px 8px",
                    fontSize: 12,
                    fontFamily: "inherit",
                    color: "#3d5046",
                  }}
                />
              </div>
            )}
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

function SettingsScreen({
  settings,
  onChange,
  onBack,
  configured,
  userEmail,
  syncStatus,
  syncError,
  onLogin,
  onLogout,
  onHistory,
}: {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
  configured: boolean;
  userEmail: string | null;
  syncStatus: string;
  syncError: string;
  onLogin: () => void;
  onLogout: () => void;
  onHistory: () => void;
}) {
  const monthlyReset = settings.resetMode === "monthly";

  async function toggleReminder(period: HabitPeriod, enabled: boolean) {
    if (enabled) {
      const ok = await requestNotifyPermission();
      if (!ok) {
        window.alert("通知の許可が必要です。ブラウザの設定から許可してください。");
        return;
      }
    }
    onChange({
      ...settings,
      reminders: {
        ...settings.reminders,
        [period]: { ...settings.reminders[period], enabled },
      },
    });
  }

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
          端末同期
        </div>
        <div style={{ background: "white", padding: "14px 20px 16px" }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
            {userEmail ? userEmail : "Googleアカウントでログイン"}
          </div>
          <div style={{ fontSize: 11, color: "#7a9182", marginTop: 4, lineHeight: 1.5 }}>
            {configured
              ? "同じGoogleアカウントでログインすると、機種変後もビンゴとカレンダーが復元されます。"
              : "apps/web/.env に Firebase Web 設定を入れると同期できます。"}
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6aaa8a", marginTop: 8 }}>
            {syncStatus}
          </div>
          {syncError && (
            <div style={{ fontSize: 11, color: "#c85834", marginTop: 6 }}>{syncError}</div>
          )}
          {configured && (
            <button
              type="button"
              onClick={userEmail ? onLogout : onLogin}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "12px 0",
                border: "none",
                borderRadius: 12,
                background: userEmail ? "#eef6f1" : "linear-gradient(135deg, #6aaa8a, #4e8f70)",
                color: userEmail ? "#3c7259" : "white",
                fontWeight: 800,
                fontSize: 13,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            >
              {userEmail ? "ログアウト" : "Googleでログイン"}
            </button>
          )}
        </div>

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
          <Toggle
            on={monthlyReset}
            onToggle={() =>
              onChange({
                ...settings,
                resetMode: monthlyReset ? "manual" : "monthly",
              })
            }
          />
        </div>
        <div
          style={{
            background: "white",
            display: "flex",
            alignItems: "center",
            padding: "14px 20px",
            gap: 14,
            borderTop: "1px solid #f2f8f4",
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>フリーマス</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              中央を最初から達成扱いにする
            </div>
          </div>
          <Toggle
            on={settings.freeSpace}
            onToggle={() => onChange({ ...settings, freeSpace: !settings.freeSpace })}
          />
        </div>
        <div
          style={{
            background: "white",
            display: "flex",
            alignItems: "center",
            padding: "14px 20px",
            gap: 14,
            borderTop: "1px solid #f2f8f4",
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>リーチ通知</div>
            <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
              あと1マスでビンゴのときに知らせる
            </div>
          </div>
          <Toggle
            on={settings.reachNotify}
            onToggle={async () => {
              if (!settings.reachNotify) {
                const ok = await requestNotifyPermission();
                if (!ok) {
                  window.alert("通知の許可が必要です。");
                  return;
                }
              }
              onChange({ ...settings, reachNotify: !settings.reachNotify });
            }}
          />
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          テーマ
        </div>
        <div style={{ background: "white", padding: "14px 20px", display: "flex", gap: 10 }}>
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...settings, theme: opt.id })}
              title={opt.label}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: settings.theme === opt.id ? "3px solid #253028" : "3px solid transparent",
                background: opt.color,
                cursor: "pointer",
              }}
            />
          ))}
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          その他
        </div>
        <div style={{ background: "white" }}>
          <button
            type="button"
            onClick={onHistory}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "14px 20px",
              background: "none",
              border: "none",
              borderBottom: "1px solid #f2f8f4",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: 700,
              color: "#253028",
              cursor: "pointer",
            }}
          >
            過去の盤を見る
          </button>
          <button
            type="button"
            onClick={() => {
              const url = `${window.location.origin}${window.location.pathname}?view=today`;
              window.location.href = url;
            }}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "14px 20px",
              background: "none",
              border: "none",
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: 700,
              color: "#253028",
              cursor: "pointer",
            }}
          >
            今日の盤（ホーム画面用）
          </button>
        </div>
        <div style={{ padding: "8px 20px 0", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          今日の盤はホーム画面に追加してウィジェット代わりに使えます。OS標準ウィジェットはアプリ化後に対応予定です。
        </div>

        <div style={{ padding: "18px 20px 8px", fontSize: 11, fontWeight: 800, color: "#a8bfb4" }}>
          リマインダー
        </div>
        <div style={{ background: "white" }}>
          {PERIODS.map((period, i) => {
            const pref = settings.reminders[period];
            return (
              <div
                key={period}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "14px 20px",
                  gap: 12,
                  borderBottom: i < PERIODS.length - 1 ? "1px solid #f2f8f4" : "none",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#253028" }}>
                    {PERIOD_LABEL[period]}
                  </div>
                  <div style={{ fontSize: 11, color: "#7a9182", marginTop: 1 }}>
                    {period === "daily" && "毎日"}
                    {period === "weekly" && "毎週日曜"}
                    {period === "monthly" && "毎月末日"}
                  </div>
                </div>
                {pref.enabled && (
                  <input
                    type="time"
                    value={pref.time}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        reminders: {
                          ...settings.reminders,
                          [period]: { ...pref, time: e.target.value || pref.time },
                        },
                      })
                    }
                    style={{
                      border: "1px solid #c5ddd0",
                      borderRadius: 8,
                      padding: "6px 8px",
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#3c7259",
                    }}
                  />
                )}
                <Toggle on={pref.enabled} onToggle={() => toggleReminder(period, !pref.enabled)} />
              </div>
            );
          })}
        </div>
        <div style={{ padding: "10px 20px 4px", fontSize: 11, color: "#a8bfb4", lineHeight: 1.5 }}>
          アプリを開いているとき、または次回起動時に通知します。端末のバックグラウンド通知はネイティブ化後に対応予定です。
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

function PeriodResetOverlay({
  period,
  onDismiss,
}: {
  period: HabitPeriod;
  onDismiss: () => void;
}) {
  const copy = RESET_COPY[period];
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 90,
        background: "rgba(18, 30, 22, 0.72)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 28,
      }}
    >
      <div
        className="reset-pop"
        style={{
          width: "100%",
          maxWidth: 300,
          background: "white",
          borderRadius: 22,
          padding: "28px 22px 22px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            margin: "0 auto 14px",
            borderRadius: 16,
            background: "linear-gradient(140deg, #6aaa8a, #3c7259)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          {period === "daily" ? "日" : period === "weekly" ? "週" : "月"}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#253028", marginBottom: 8 }}>
          {copy.title}
        </div>
        <div style={{ fontSize: 13, color: "#7a9182", fontWeight: 600, marginBottom: 22, lineHeight: 1.5 }}>
          {copy.sub}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            width: "100%",
            padding: "13px 0",
            background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
            border: "none",
            borderRadius: 14,
            fontSize: 15,
            fontWeight: 800,
            color: "white",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          はじめる
        </button>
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

function HistoryScreen({
  history,
  freeSpace,
  onBack,
}: {
  history: BoardArchive[];
  freeSpace: boolean;
  onBack: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(history[0]?.id ?? null);
  const selected = history.find((h) => h.id === openId) ?? null;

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
        <span style={{ fontSize: 15, fontWeight: 800, color: "#253028" }}>過去の盤</span>
        <div style={{ width: 60 }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        {history.length === 0 ? (
          <div style={{ fontSize: 13, color: "#a8bfb4", textAlign: "center", paddingTop: 40 }}>
            リセットされた盤がここに残ります
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {history.map((item) => (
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
                    {Object.keys(item.stamps).length} / 9 マス
                  </div>
                </button>
              ))}
            </div>
            {selected && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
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
                    isFree={freeSpace && i === FREE_INDEX}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TodayWidget({
  habits,
  stamps,
  freeSpace,
  onToggle,
  onOpenApp,
}: {
  habits: HabitCell[];
  stamps: CellStamps;
  freeSpace: boolean;
  onToggle: (i: number) => void;
  onOpenApp: () => void;
}) {
  const shown = visibleStamps(stamps, freeSpace, "daily");
  const done = Object.keys(shown).length;
  return (
    <div
      style={{
        minHeight: "100dvh",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        background: "var(--sage-50)",
        fontFamily: "var(--font-jp)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700 }}>今日の盤</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)" }}>
            {done} / 9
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
          gridTemplateColumns: "repeat(3, 1fr)",
          gridTemplateRows: "repeat(3, 1fr)",
          gap: 8,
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
            isFree={freeSpace && i === FREE_INDEX}
          />
        ))}
      </div>
    </div>
  );
}

/* ─── App Root ───────────────────────────────────────────────── */

export default function App() {
  const saved = useMemo(() => loadState(), []);
  const isTodayView = new URLSearchParams(window.location.search).get("view") === "today";
  const [screen, setScreen] = useState<Screen>("home");
  const [period, setPeriod] = useState<HabitPeriod>("daily");
  const [habitsByPeriod, setHabitsByPeriod] = useState<HabitsByPeriod>(
    saved?.habitsByPeriod ?? DEFAULT_HABITS,
  );
  const [stampsByPeriod, setStampsByPeriod] = useState<StampsByPeriod>(() => {
    const base = saved?.stampsByPeriod ?? EMPTY_STAMPS;
    const free = saved?.settings.freeSpace ?? true;
    const next = { ...base };
    for (const p of PERIODS) {
      next[p] = withFreeStamp(base[p] ?? {}, free, currentPeriodKey(p));
    }
    return next;
  });
  const [periodKeys, setPeriodKeys] = useState<Record<HabitPeriod, string>>(
    saved?.periodKeys ?? { daily: "", weekly: "", monthly: "" },
  );
  const [dailyLog, setDailyLog] = useState<Record<string, number[]>>(saved?.dailyLog ?? {});
  const [settings, setSettings] = useState<Settings>(saved?.settings ?? DEFAULT_SETTINGS);
  const [lastReminderSent, setLastReminderSent] = useState<
    Partial<Record<HabitPeriod, string>>
  >(saved?.lastReminderSent ?? {});
  const [boardHistory, setBoardHistory] = useState<BoardArchive[]>(saved?.boardHistory ?? []);
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>(saved?.userTemplates ?? []);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [celeb, setCeleb] = useState<{ line: number[]; count: number } | null>(null);
  const [resetPeriod, setResetPeriod] = useState<HabitPeriod | null>(null);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);

  const persist = useMemo<AppPersist>(
    () => ({
      habitsByPeriod,
      stampsByPeriod,
      periodKeys,
      dailyLog,
      settings,
      lastReminderSent,
      boardHistory,
      userTemplates,
      updatedAt: Date.now(),
    }),
    [habitsByPeriod, stampsByPeriod, periodKeys, dailyLog, settings, lastReminderSent, boardHistory, userTemplates],
  );

  const applyPersist = useCallback((next: AppPersist) => {
    setHabitsByPeriod(normalizeHabits(next.habitsByPeriod));
    setStampsByPeriod(next.stampsByPeriod);
    setPeriodKeys(next.periodKeys);
    setDailyLog(next.dailyLog);
    setSettings({
      ...DEFAULT_SETTINGS,
      ...next.settings,
      reminders: {
        ...DEFAULT_REMINDERS,
        ...next.settings?.reminders,
      },
    });
    setLastReminderSent(next.lastReminderSent ?? {});
    setBoardHistory(next.boardHistory ?? []);
    setUserTemplates(normalizeUserTemplates(next.userTemplates));
  }, []);

  const sync = useAuthSync(persist, applyPersist);

  const statusLabel =
    !sync.configured
      ? "未設定"
      : sync.status === "syncing"
        ? "同期中…"
        : sync.status === "synced"
          ? "同期済み"
          : sync.status === "error"
            ? "同期エラー"
            : sync.user
              ? "接続中"
              : "未ログイン";

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  const didPeriodResetRef = useRef(false);
  useEffect(() => {
    if (didPeriodResetRef.current) return;
    didPeriodResetRef.current = true;
    const nowKeys: Record<HabitPeriod, string> = {
      daily: currentPeriodKey("daily"),
      weekly: currentPeriodKey("weekly"),
      monthly: currentPeriodKey("monthly"),
    };
    const resets: HabitPeriod[] = [];
    const archives: BoardArchive[] = [];
    setStampsByPeriod((prev) => {
      const next = { ...prev };
      for (const p of PERIODS) {
        const prevKey = periodKeys[p];
        if (!prevKey) continue;
        if (prevKey === nowKeys[p]) continue;
        if (p === "monthly" && settings.resetMode === "manual") continue;
        archives.push({
          id: `${p}-${prevKey}-${Date.now()}`,
          period: p,
          key: prevKey,
          stamps: { ...prev[p] },
          habits: habitsByPeriod[p].map((h) => ({ ...h })),
          savedAt: new Date().toISOString(),
        });
        next[p] = settings.freeSpace ? { [FREE_INDEX]: nowKeys[p] } : {};
        resets.push(p);
      }
      return next;
    });
    if (archives.length > 0) {
      setBoardHistory((prev) => [...archives, ...prev].slice(0, 36));
    }
    if (resets.length > 0) {
      setHabitsByPeriod((prev) => {
        const next = { ...prev };
        for (const p of resets) {
          next[p] = next[p].map((h) => ({ ...h, times: 0 }));
        }
        return next;
      });
    }
    setPeriodKeys((prev) => {
      const next = { ...prev };
      for (const p of PERIODS) next[p] = nowKeys[p];
      return next;
    });
    if (resets.length > 0) {
      const rank: HabitPeriod[] = ["monthly", "weekly", "daily"];
      setResetPeriod(rank.find((p) => resets.includes(p)) ?? resets[0]);
    }
  }, []);

  const prevFreeRef = useRef(settings.freeSpace);
  useEffect(() => {
    if (prevFreeRef.current === settings.freeSpace) return;
    prevFreeRef.current = settings.freeSpace;
    setStampsByPeriod((prev) => {
      const next = { ...prev };
      for (const p of PERIODS) {
        if (settings.freeSpace) {
          next[p] = withFreeStamp(prev[p], true, currentPeriodKey(p));
        } else {
          const copy = { ...prev[p] };
          delete copy[FREE_INDEX];
          next[p] = copy;
        }
      }
      return next;
    });
  }, [settings.freeSpace]);

  useEffect(() => {
    saveState({
      ...persist,
      updatedAt: Date.now(),
    });
  }, [persist]);

  const streak = useMemo(() => calcStreak(dailyLog), [dailyLog]);
  const summary = todaySummaryLine(
    Object.keys(visibleStamps(stampsByPeriod.daily, settings.freeSpace, "daily")).length,
  );

  function remainingFor(p: HabitPeriod): number {
    return 9 - Object.keys(visibleStamps(stampsByPeriod[p], settings.freeSpace, p)).length;
  }

  function toggleDailyCell(i: number) {
    if (settings.freeSpace && i === FREE_INDEX) return;
    const cell = habitsByPeriod.daily[i];
    if (!cell) return;
    const currentlyOn = i in stampsByPeriod.daily;
    const goal = cell.goal ?? 0;
    const times = cell.times ?? 0;
    let nextOn = currentlyOn;
    let nextTimes = times;
    if (!currentlyOn) {
      nextOn = true;
      nextTimes = 1;
    } else if (goal > 0 && times < goal) {
      nextTimes = times + 1;
      nextOn = true;
    } else {
      nextOn = false;
      nextTimes = 0;
    }
    setHabitsByPeriod((prev) => {
      const list = [...prev.daily];
      list[i] = { ...list[i], times: nextTimes };
      return { ...prev, daily: list };
    });
    setStampsByPeriod((prev) => {
      const current = { ...prev.daily };
      if (nextOn) current[i] = todayKey();
      else delete current[i];
      return { ...prev, daily: current };
    });
    setDailyLog((prev) => {
      const today = todayKey();
      const current = new Set(prev[today] ?? []);
      if (nextOn) current.add(i);
      else current.delete(i);
      const next = { ...prev };
      if (current.size === 0) delete next[today];
      else next[today] = [...current].sort((a, b) => a - b);
      return next;
    });
  }

  function fireReminders() {
    const today = todayKey();
    for (const p of PERIODS) {
      const pref = settings.reminders[p];
      if (!isReminderDue(p, pref)) continue;
      const sentKey = `${p}:${today}`;
      if (lastReminderSent[p] === sentKey) continue;
      const remaining = remainingFor(p);
      if (remaining <= 0) continue;
      sendReminderNotification(p, remaining);
      setReminderBanner(reminderBody(p, remaining));
      setLastReminderSent((prev) => ({ ...prev, [p]: sentKey }));
    }
  }

  useEffect(() => {
    fireReminders();
    const timers: number[] = [];
    for (const p of PERIODS) {
      const ms = msUntilReminder(p, settings.reminders[p]);
      if (ms == null) continue;
      timers.push(window.setTimeout(fireReminders, Math.min(ms + 250, 86_400_000)));
    }
    const onVis = () => {
      if (document.visibilityState === "visible") fireReminders();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [settings.reminders, stampsByPeriod, lastReminderSent]);

  function removeDayStamp(day: string, idx: number) {
    setDailyLog((prev) => {
      const next = { ...prev };
      const list = (next[day] ?? []).filter((i) => i !== idx);
      if (list.length === 0) delete next[day];
      else next[day] = list;
      return next;
    });
    if (day === todayKey()) {
      setStampsByPeriod((prev) => {
        const daily = { ...prev.daily };
        delete daily[idx];
        return { ...prev, daily };
      });
    }
  }

  if (isTodayView) {
    return (
      <TodayWidget
        habits={habitsByPeriod.daily}
        stamps={stampsByPeriod.daily}
        freeSpace={settings.freeSpace}
        onToggle={toggleDailyCell}
        onOpenApp={() => {
          window.location.href = window.location.pathname || "/";
        }}
      />
    );
  }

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
        backgroundColor: "var(--sage-50)",
        backgroundImage: `
          radial-gradient(circle, rgba(106,170,138,0.18) 1px, transparent 1px),
          linear-gradient(175deg, var(--sage-50) 0%, #f4f9f5 55%, var(--sage-50) 100%)
        `,
        backgroundSize: "24px 24px, 100% 100%",
      }}
    >
      {screen === "home" && (
        <HomeScreen
          habitsByPeriod={habitsByPeriod}
          setHabitsByPeriod={setHabitsByPeriod}
          stampsByPeriod={stampsByPeriod}
          setStampsByPeriod={setStampsByPeriod}
          dailyLog={dailyLog}
          setDailyLog={setDailyLog}
          period={period}
          setPeriod={setPeriod}
          onGear={() => setScreen("settings")}
          onEdit={() => setScreen("edit")}
          onHistory={() => setScreen("history")}
          onDaySelect={(d) => setSelectedDay(d)}
          selectedDay={selectedDay}
          celeb={celeb}
          setCeleb={setCeleb}
          streak={streak}
          summary={summary}
          reminderBanner={reminderBanner}
          resetPeriod={resetPeriod}
          onDismissReset={() => setResetPeriod(null)}
          freeSpace={settings.freeSpace}
          reachNotify={settings.reachNotify}
        />
      )}
      {screen === "settings" && (
        <SettingsScreen
          settings={settings}
          onChange={setSettings}
          onBack={() => setScreen("home")}
          configured={sync.configured}
          userEmail={sync.user?.email ?? null}
          syncStatus={statusLabel}
          syncError={sync.error}
          onLogin={() => void sync.login()}
          onLogout={() => void sync.logout()}
          onHistory={() => setScreen("history")}
        />
      )}
      {screen === "edit" && (
        <EditCellsScreen
          period={period}
          habits={habitsByPeriod[period]}
          freeSpace={settings.freeSpace}
          userTemplates={userTemplates}
          onSaveTemplate={(name, cells) => {
            setUserTemplates((prev) => {
              const nextCells = cloneCellsAsTemplate(cells);
              const existing = prev.find((t) => t.name === name);
              if (existing) {
                return prev.map((t) => (t.id === existing.id ? { ...t, cells: nextCells } : t));
              }
              return [
                { id: `tpl-${Date.now()}`, name, cells: nextCells },
                ...prev,
              ].slice(0, 20);
            });
          }}
          onDeleteTemplate={(id) => {
            setUserTemplates((prev) => prev.filter((t) => t.id !== id));
          }}
          onSave={(h) => {
            setHabitsByPeriod((prev) => ({ ...prev, [period]: h }));
            setScreen("home");
          }}
          onCancel={() => setScreen("home")}
        />
      )}
      {screen === "history" && (
        <HistoryScreen
          history={boardHistory}
          freeSpace={settings.freeSpace}
          onBack={() => setScreen("home")}
        />
      )}
      {selectedDay && screen === "home" && (
        <DayDetailSheet
          dayKey={selectedDay}
          habits={habitsByPeriod.daily}
          indices={dailyLog[selectedDay] ?? []}
          onRemove={(idx) => removeDayStamp(selectedDay, idx)}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </div>
  );
}
