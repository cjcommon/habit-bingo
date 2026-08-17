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

MVP は localStorage 完結を想定。バックエンドは必須ではありません。

## 仕様

詳細は [docs/SPEC.md](./docs/SPEC.md) を参照。
