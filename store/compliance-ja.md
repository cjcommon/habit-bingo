# ストア申告メモ（習慣ビンゴ）

最終更新: 2026-08-26  
パッケージ: `net.cosmojapan.habitbingo`  
バージョン: `1.0.0`（versionCode 1）  
事業者: 株式会社コスモジャパン / privacy@cosmo-japan.net  
料金: **無料（広告・アプリ内課金なし）**

## 年齢・コンテンツ

| 項目 | 推奨回答 |
|------|----------|
| 対象年齢 | 4+（App Store） / 全年齢（Play） |
| ユーザー生成コンテンツ | 端末内の習慣ラベル・テンプレのみ。他ユーザーへの公開フィードなし |
| チャット / SNS | なし（OS 共有シートのみ） |
| 暴力・ギャンブル等 | なし |

## ログイン・同期

| 項目 | 回答 |
|------|------|
| アカウント | 任意（Google ログイン） |
| 同期 | Firebase Authentication + Cloud Firestore |
| ログインなし | 端末内のみ保存 |

## Google Play — Data safety（目安）

| データ種別 | 収集 | 共有 | 目的 |
|------------|------|------|------|
| 氏名 / メール（Google） | ログイン時のみ | Google（Auth） | アカウント・同期 |
| アプリ内コンテンツ（習慣・盤） | ログイン時クラウド保存 | いいえ（当社販売なし） | アプリ機能 |
| デバイス ID / 広告 ID | なし（AdMob 未導入） | — | — |
| 位置情報 | なし | — | — |
| 購入履歴 | なし | — | — |

- ログイン利用者は「データ収集あり」／未ログインのみなら端末内のみ
- 暗号化転送: Firebase は HTTPS
- 削除リクエスト: 設定の端末消去 / クラウド消去 / アカウント連携削除。メールでも対応可

## App Store — App Privacy（目安）

| データ | 用途 | トラッキング |
|--------|------|--------------|
| Contact Info（Email） | App Functionality（ログイン時） | いいえ |
| User Content（習慣記録） | App Functionality（同期時） | いいえ |
| Device ID | なし | — |
| Advertising Data | なし | — |

Privacy Manifest（iOS）: 広告トラッキングなし。UserDefaults 利用理由のみ。

## 公開URL（ホスト反映後）

| 用途 | URL |
|------|-----|
| サポート | https://cosmojapan.net/apps/habitbingo/support |
| プライバシー | https://cosmojapan.net/apps/habitbingo/privacy |
| 利用規約 | https://cosmojapan.net/apps/habitbingo/terms |
| 原本 | `apps/web/public/legal/` |

## アセット配置

| 用途 | パス |
|------|------|
| マスターアイコン | `apps/web/brand/icon-1024.png` |
| Adaptive 前景 | `apps/web/brand/icon-foreground.png` |
| Feature Graphic | `apps/web/public/store/feature-graphic-1024x500.png` |
| 掲載文 | `store/listing/` |
| リリースノート | `store/release-notes-ja.txt` |
| スクショ | `store/screenshots/`（`pnpm store:screenshots`） |

## 提出前チェック（人がやること）

詳細は [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md)。
