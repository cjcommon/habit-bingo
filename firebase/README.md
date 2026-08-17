# Firebase 設定

プロジェクト: [habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/overview)

## バックエンド（Admin SDK）

Firestore への読み書きは `backend/` の Hono API が Firebase Admin SDK 経由で行います。

- 認証情報: `backend/.env`（`FIREBASE_PROJECT_ID` 等）
- 初期化: `backend/src/firebase.ts`
- コレクション: `habits`, `stamps`, `boards`, `bingos`, `settings`

詳細は [backend/README.md](../backend/README.md) を参照してください。

## フロントエンド（今後）

クライアント SDK の設定ファイル（`firebase.json` 等）は、Capacitor 化や Auth 連携時に本ディレクトリへ追加予定です。

現時点の React アプリ（`apps/web`）はローカル state / localStorage で動作し、API 経由の永続化は未接続です。
