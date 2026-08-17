# 習慣ビンゴ 仕様（MVP）

## ゴール

習慣ビンゴを主軸に、スタンプがカレンダーにも残る体験を作る。

## 画面

| 画面 | 役割 |
|------|------|
| HomeBingoScreen | 今月ボード、スタンプ |
| CalendarScreen | 月カレンダー＋直近記録 |
| DayDetailSheet | 日ごとの記録確認・取消 |
| EditCellsScreen | マス編集・テンプレ |
| BingoCelebration | ビンゴ演出 |
| SettingsScreen | サイズ・リセット・法務 |

## データ（localStorage・単一ソース）

- `habits[]`: id, label, color, order
- `board`: month, size, cellIds
- `stamps[]`: habitId, date（ビンゴもカレンダーもこれ）
- `bingos[]`: month, at, lines
- `settings`: size, resetMode

## やらない（V2）

ログイン同期、通知、統計グラフ、友達共有
