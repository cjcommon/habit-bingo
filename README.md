# 習慣ビンゴ（habit-bingo）

ビンゴマスにスタンプすると、同じ記録がカレンダーにも残る習慣アプリのモノレポです。

表示名（仮）: **習慣ビンゴ**

## コンセプト

- 自分でマスを決めたビンゴにスタンプする（達成ゲーム）
- スタンプはカレンダーのその日にも自動記録される（振り返り）
- 抽選ルーレットではなく、積み上げ・可視化が主役

## 構成

```
habit-bingo/
├── apps/
│   ├── web/     # React + Vite（のち Capacitor）
│   └── api/     # Hono ローカル API 骨格
├── backend/     # Hono + Firebase Admin（Docker、任意）
├── packages/
│   ├── types/
│   └── utils/
├── docs/        # 仕様・画面構成
└── firebase/    # Firebase メモ
```

## 前提

- Node.js 20+ / pnpm 9+

## 開発

```bash
pnpm install
pnpm dev    # http://localhost:5173
```

MVP の UI は localStorage / 端末内 state で動作します。  
Firestore 連携は `backend/`（Hono + Firebase Admin）経由で行い、フロントからの直接アクセスはしません。

## Backend / Firebase

プロジェクト: [habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/overview)

```bash
cp backend/.env.example backend/.env
# サービスアカウントの値を .env に転記
docker-compose up -d
curl http://localhost:3001/health
```

詳細: [backend/README.md](./backend/README.md) / [firebase/README.md](./firebase/README.md)

## リリース / ストア

- チェックリスト: [store/RELEASE_CHECKLIST.md](./store/RELEASE_CHECKLIST.md)
- 掲載文: [store/listing/ja.md](./store/listing/ja.md)
- 申告メモ: [store/compliance-ja.md](./store/compliance-ja.md)

```bash
pnpm icons:generate
pnpm store:screenshots
pnpm store:video              # プレゼン用操作動画（store/videos/）
pnpm deploy:android          # debug APK
pnpm keystore:android        # 要 ANDROID_KEYSTORE_PASSWORD
pnpm deploy:android:aab      # 署名付き AAB
```

## 仕様

詳細は [docs/SPEC.md](./docs/SPEC.md) を参照。
