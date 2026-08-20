import type { HabitPeriod, ThemeId } from "@habit-bingo/types";
import { cellsFromLabels, type HabitsByPeriod } from "./lib/storage";

export const DEFAULT_HABITS: HabitsByPeriod = {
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

export const THEME_OPTIONS: { id: ThemeId; label: string; color: string }[] = [
  { id: "sage", label: "セージ", color: "#3c7259" },
  { id: "coral", label: "コーラル", color: "#c85834" },
  { id: "ocean", label: "オーシャン", color: "#1f5f7c" },
  { id: "lavender", label: "ラベンダー", color: "#5a4184" },
  { id: "autumn", label: "オータム", color: "#7c5a22" },
];

export const TEMPLATES: Record<string, Record<HabitPeriod, string[]>> = {
  勉強: {
    daily: ["読書", "単語", "復習", "問題集", "ノート整理", "動画学習", "休憩", "計画確認", "日記"],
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
    daily: ["散歩", "筋トレ", "ストレッチ", "姿勢", "水", "睡眠", "スクワット", "体幹", "クールダウン"],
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
    daily: ["早起き", "料理", "片付け", "水を飲む", "良い睡眠", "入浴", "日記", "感謝", "節約"],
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

export const STAMP_ROTS = [-3, 2, -4, 3, 0, -3, 4, -2, 3];

export const HABIT_COLORS = [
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

export const DAY_ABBR = ["日", "月", "火", "水", "木", "金", "土"];

export const RESET_COPY: Record<HabitPeriod, { title: string; sub: string }> = {
  daily: { title: "新しい1日", sub: "デイリーの盤がリセットされました" },
  weekly: { title: "新しい1週間", sub: "ウィークリーの盤がリセットされました" },
  monthly: { title: "新しい1ヶ月", sub: "マンスリーの盤がリセットされました" },
};

export const ANIMATION_MS = 450;
export const TEMPLATE_NAME_MAX = 16;
export const HABIT_LABEL_MAX = 8;
export const HABIT_NOTE_MAX = 12;
