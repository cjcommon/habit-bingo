# Firebase 設定

プロジェクト: [habit-bingo-app](https://console.firebase.google.com/project/habit-bingo-app/overview)

端末同期は **Firebase Auth（Googleログイン）+ Firestore** だけで成立します。Hono バックエンドは不要です。

匿名ログインでは機種変後に同じユーザーとみなせないため、Google アカウントを使います。

## コンソールでやること（Web）

1. **Authentication** → サインイン方法 → **Google** を有効化
2. **Firestore Database** を作成（本番モード可。ルールは次項）
3. プロジェクトの設定 → マイアプリ → **ウェブアプリ** を追加し、設定値をコピー
4. Firestore ルールに `firebase/firestore.rules` の内容を貼る（または Firebase CLI でデプロイ）
5. Authentication → 設定 → 承認済みドメインに `localhost` と本番ホストがあることを確認

## コンソールでやること（Android リリース）

1. プロジェクトの設定 → マイアプリ → **Android** を追加
2. パッケージ名: `net.cosmojapan.habitbingo`
3. デバッグ / リリースの **SHA-1・SHA-256** を登録（キーストア生成後に `keytool -list -v` で確認）
4. ダウンロードした `google-services.json` を  
   `apps/web/android/app/google-services.json` に配置  
   （ひな形: `google-services.json.example`）
5. Google ログイン用の OAuth クライアントが Android 用に作成されていることを確認

## アプリ側（Web）

```bash
cp apps/web/.env.example apps/web/.env
# apiKey / appId / messagingSenderId などを転記
# 任意: VITE_PRIVACY_POLICY_URL / VITE_TERMS_URL / VITE_SUPPORT_URL
```

設定画面の「Googleでログイン」で同期が始まります。データは `users/{uid}/sync/state` に保存されます。

## 法務ページのホスト公開

`apps/web/public/legal/` を次のパスへデプロイする想定です。

- `https://cosmojapan.net/apps/habitbingo/privacy` ← privacy.html
- `https://cosmojapan.net/apps/habitbingo/terms` ← terms.html
- `https://cosmojapan.net/apps/habitbingo/support` ← support.html

## バックエンド（Admin SDK・任意）

サーバーから管理するときだけ `backend/` を使います。詳細は [backend/README.md](../backend/README.md)。
