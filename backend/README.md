# Backend API（Hono + Firebase Admin SDK）

習慣ビンゴのバックエンド API です。Firestore への読み書きは Firebase Admin SDK 経由で行います。

Firebase プロジェクト: [habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/overview)

## 前提

- Docker / Docker Compose
- Firebase プロジェクト（Firestore 有効化済み）

## 初期セットアップ

### 1. 環境変数ファイルを作成

```bash
cp backend/.env.example backend/.env
```

### 2. Firebase Admin SDK 用の認証情報を設定

1. [Firebase Console - habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/settings/serviceaccounts/adminsdk) を開く
2. **プロジェクトの設定** → **サービスアカウント** を開く
3. **新しい秘密鍵の生成** で JSON をダウンロードする
4. JSON の以下の値を `backend/.env` に転記する

| JSON キー | .env 変数 |
|-----------|-----------|
| `project_id` | `FIREBASE_PROJECT_ID`（`habit-bingo-app`） |
| `client_email` | `FIREBASE_CLIENT_EMAIL` |
| `private_key` | `FIREBASE_PRIVATE_KEY` |

`FIREBASE_PRIVATE_KEY` は改行を `\n` に置き換え、1 行で記述してください。

```env
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"
```

> **注意:** `serviceAccountKey.json` は Git 管理しません。`.env` に必要な値だけを設定してください。

### 3. Docker で起動

プロジェクトルート（`habit-bingo/`）で実行します。

```bash
docker-compose up -d
```

### 4. ヘルスチェック

```bash
curl http://localhost:3001/health
```

期待レスポンス:

```json
{
  "status": "ok",
  "service": "habit-bingo-backend"
}
```

## ローカル開発（Docker なし）

```bash
cd backend
npm install
cp .env.example .env
# .env に Firebase 認証情報を設定
npm run dev
```

## API エンドポイント

| メソッド | パス | 説明 |
|----------|------|------|
| GET | `/health` | ヘルスチェック |
| POST | `/habits` | 習慣作成 |
| GET | `/habits` | 習慣一覧 |
| GET | `/habits/:id` | 習慣取得 |
| POST | `/stamps` | スタンプ作成（同一 habitId+date は冪等） |
| GET | `/stamps?month=YYYY-MM` | スタンプ一覧 |
| DELETE | `/stamps/:id` | スタンプ削除 |
| POST | `/boards` | 月ボード upsert |
| GET | `/boards/:month` | 月ボード取得 |
| POST | `/bingos` | ビンゴ記録作成 |
| GET | `/bingos?month=YYYY-MM` | ビンゴ履歴 |
| PUT | `/settings` | 設定 upsert |
| GET | `/settings` | 設定取得 |

### POST /habits

```bash
curl -X POST http://localhost:3001/habits \
  -H "Content-Type: application/json" \
  -d '{
    "label": "読書15分",
    "color": "#4e8f70",
    "order": 0
  }'
```

### POST /stamps

```bash
curl -X POST http://localhost:3001/stamps \
  -H "Content-Type: application/json" \
  -d '{
    "habitId": "HABIT_ID",
    "date": "2026-08-17"
  }'
```

### POST /boards

```bash
curl -X POST http://localhost:3001/boards \
  -H "Content-Type: application/json" \
  -d '{
    "month": "2026-08",
    "size": 3,
    "cellIds": ["a","b","c","d","e","f","g","h","i"]
  }'
```

## ディレクトリ構成

```
backend/
├── src/
│   ├── index.ts          # エントリポイント・CORS
│   ├── firebase.ts       # Firebase Admin 初期化
│   ├── routes/
│   │   ├── health.ts
│   │   ├── habits.ts
│   │   ├── stamps.ts
│   │   ├── boards.ts
│   │   ├── bingos.ts
│   │   └── settings.ts
│   └── types/
├── Dockerfile
├── .env.example
└── README.md
```

## Firestore コレクション

| コレクション | フィールド |
|--------------|------------|
| `habits` | `label`, `color`, `order`, `createdAt`, `updatedAt` |
| `stamps` | `habitId`, `date`, `createdAt` |
| `boards` | `month`, `size`, `cellIds`, `createdAt`, `updatedAt` |
| `bingos` | `month`, `at`, `lines`, `createdAt` |
| `settings` | `size`, `resetMode`, `updatedAt`（doc id: `default`） |

複合クエリ（`stamps` の habitId+date、`stamps` の month 範囲）は、初回実行時に Firebase Console のインデックス案内に従って作成してください。

## セキュリティ

- `.env` と `serviceAccountKey.json` は Git 管理しません
- フロントエンドから Firestore へ直接アクセスせず、本 API を経由してください
- 現行の `apps/web` は localStorage 完結で、API 永続化は未接続です
