# 習慣ビンゴ 仕様（MVP）

## ゴール

習慣ビンゴを主軸に、スタンプがカレンダーにも残る体験を作る。

## 画面

| 画面 | 役割 |
|------|------|
| HomeScreen | 上半分カレンダー＋下半分ビンゴ（一体） |
| PeriodTabs | デイリー / ウィークリー / マンスリー切替 |
| DayDetailSheet | 日ごとの記録確認・取消 |
| EditCellsScreen | 期間ごとのマス編集・プリセット/マイテンプレート・メモ/回数 |
| BingoCelebration | ビンゴ演出 |
| HistoryScreen | リセット後の過去盤（読み取り専用） |
| SettingsScreen | 同期・フリーマス・リーチ通知・テーマ・リマインダー |
| TodayWidget | `/?view=today` のコンパクト盤（ホーム画面用） |

## レイアウト

- ホームは下タブなし
- 上半分: 月カレンダー
- 下半分: ビンゴ盤（期間タブ付き）

## データ（localStorage `habitbingo:v1`・単一ソース）

- `habitsByPeriod`: 期間ごと9マス。各マスは `{ label, note, goal, times }`
- `stampsByPeriod`: マス index → 日付キー
- `periodKeys`: 現在の日/週/月キー（切れ目判定）
- `dailyLog`: カレンダー用。日付 → 押したマス index
- `boardHistory`: リセット時に退避した盤（最大36件）
- `userTemplates`: 自分で保存したテンプレート（名前 + 9マス、最大20件）
- `settings`: size, resetMode, reminders, freeSpace, reachNotify, theme

旧データ（マスが文字列配列）は読み込み時に正規化する。

## あると便利（実装済み）

- フリーマス: 中央（index 4）を最初から達成扱いにする
- リーチ通知: あと1マスでビンゴのときにブラウザ通知
- マスのメモ / 回数: 編集画面でメモと目標回数。回数マスは目標まで連打
- マイテンプレート: 編集中の9マスを名前付きで保存し、あとから適用・削除できる
- 過去の盤: 日/週/月の切れ目で現在盤を履歴へ退避して閲覧
- 今日の盤: `/?view=today`（PWAショートカット可）。OS標準ウィジェットはネイティブ化後
- テーマ色: sage / coral / ocean / lavender / autumn

## 継続まわり（ローカル）

- 連続日数: デイリーで1マス以上押した日が何日続いたか（今日未記録なら昨日までの連続）
- 今日サマリー: 「今日は残りnつ」（フリーマス込み）
- 期間リセット: 日/週/月の切れ目で該当ビンゴ盤をクリアし演出。旧盤は履歴へ
- リマインダー: 設定の時刻に通知（アプリ起動中／次回起動）。デイリー毎日・ウィークリー日曜・マンスリー月末

## Backend / Firebase

- プロジェクト: `habit-bingo-app`
- 端末同期: フロントの Auth + Firestore（`users/{uid}/sync/state`）
- Googleログイン必須（機種変後の復元）
- Admin SDK: `backend/` は任意

## やらない（V2）

バックグラウンドOS通知、ホーム画面ウィジェット（ネイティブ）、統計グラフ、友達共有
