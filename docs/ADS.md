# 広告設定

広告は `@capacitor-community/admob` を使った Android ネイティブ版のみで表示します。Web版では広告APIを呼び出しません。

## 表示タイミング

- ビンゴ達成演出を閉じたとき: 3回に1回だけインタースティシャルを表示
- マス編集画面の「広告を見て追加シャッフル」: 報酬広告の視聴完了後だけシャッフルして保存

広告の読み込み失敗や途中離脱では、ビンゴ操作や通常のシャッフルを妨げません。インタースティシャルには60秒のクールダウンがあります。

## テスト広告から本番広告への切り替え

現在はGoogle提供のテストApp ID・テスト広告ユニットIDを使用しています。

本番公開前に以下を設定・変更してください。

1. `apps/web/android/app/src/main/res/values/strings.xml` の `admob_app_id` をAdMobのApp IDへ変更
2. `VITE_ADMOB_INTERSTITIAL_ID` と `VITE_ADMOB_REWARDED_ID` に本番広告ユニットIDを設定
3. `VITE_ADMOB_TESTING=false` を設定
4. Google Playのデータセーフティ、プライバシーポリシー、同意取得設定を広告利用に合わせて更新
