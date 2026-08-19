# Firebase 設定

プロジェクト: [habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/overview)

端末同期は **Firebase Auth（Googleログイン）+ Firestore** だけで成立します。Hono バックエンドは不要です。

匿名ログインでは機種変後に同じユーザーとみなせないため、Google アカウントを使います。

## コンソールでやること

1. **Authentication** → サインイン方法 → **Google** を有効化
2. **Firestore Database** を作成（本番モード可。ルールは次項）
3. プロジェクトの設定 → マイアプリ → **ウェブアプリ** を追加し、設定値をコピー
4. Firestore ルールに `firebase/firestore.rules` の内容を貼る（または Firebase CLI でデプロイ）
5. Authentication → 設定 → 承認済みドメインに `localhost` があることを確認

## アプリ側

```bash
cp apps/web/.env.example apps/web/.env
# apiKey / appId / messagingSenderId などを転記
```

設定画面の「Googleでログイン」で同期が始まります。データは `users/{uid}/sync/state` に保存されます。

## バックエンド（Admin SDK・任意）

サーバーから管理するときだけ `backend/` を使います。詳細は [backend/README.md](../backend/README.md)。
