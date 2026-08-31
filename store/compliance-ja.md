# ストア申告メモ（習慣ビンゴ）

最終更新: 2026-08-26  
パッケージ: `net.cosmojapan.habitbingo`  
バージョン: `1.0.0`（versionCode 1）  
事業者: 株式会社コスモジャパン / privacy@cosmo-japan.net  
料金: **無料（広告表示あり・アプリ内課金なし）**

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
| デバイス ID / 広告 ID | AdMob SDK利用時に収集される場合あり | Google（広告配信） | 広告・不正防止 |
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
| Device ID | Advertising / App Functionality（AdMob利用時） | いいえ |
| Advertising Data | Advertising（AdMob利用時） | いいえ |

Privacy Manifest（iOS）: iOS広告対応時にAdMobの必要な設定とトラッキング同意を追加する。

## アセット配置

| 用途 | パス | サイズ |
|------|------|--------|
| Play アプリアイコン | `store/assets/icon-512.png` | 512×512 |
| Feature Graphic | `store/assets/feature-graphic-1024x500.png` | 1024×500 |
| Feature Graphic 背景 | `store/assets/feature-graphic-background.png` | 1024×500（アイコン背景） |
| Feature Graphic 前景 | `store/assets/feature-graphic-foreground.png` | 1024×500（透過 PNG） |
| Adaptive 前景 | `store/assets/adaptive-foreground-1024.png` | 1024×1024（セーフゾーン付き） |
| スクショ 16:9 | `store/assets/screenshots-16x9/` | 1920×1080 |
| スクショ 縦 | `store/screenshots/` | 1290×2796 |
| 掲載文 | `store/listing/` | — |
| 再生成 | `pnpm store:assets` / `pnpm store:screenshots:16x9` |

## 提出前チェック（人がやること）

詳細は [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md)。
