# 習慣ビンゴ 仕様（MVP）

## ゴール

習慣ビンゴを主軸に、スタンプがカレンダーにも残る体験を作る。

## 画面

| 画面 | 役割 |
|------|------|
| HomeScreen | 上半分カレンダー＋下半分ビンゴ（一体） |
| PeriodTabs | デイリー / ウィークリー / マンスリー切替 |
| DayDetailSheet | 日ごとの記録確認・取消 |
| EditCellsScreen | 期間ごとのマス編集・テンプレ |
| BingoCelebration | ビンゴ演出 |
| SettingsScreen | リセット・法務 |

## レイアウト

- ホームは下タブなし
- 上半分: 月カレンダー
- 下半分: ビンゴ盤（期間タブ付き）

## データ（localStorage・単一ソース）

- `habits[]`: id, label, color, order, period(`daily`/`weekly`/`monthly`)
- `board`: month, size, period, cellIds
- `stamps[]`: habitId, date, period（ビンゴもカレンダーもこれ）
- `bingos[]`: month, period, at, lines
- `settings`: size, resetMode

## Backend / Firebase（実験・未接続）

- プロジェクト: `habit-bingo-app`
- Admin SDK: `backend/src/firebase.ts`
- コレクション: `habits`, `stamps`, `boards`, `bingos`, `settings`
- 現行 `apps/web` は API 未接続（localStorage 想定）

## やらない（V2）

ログイン同期、通知、統計グラフ、友達共有
