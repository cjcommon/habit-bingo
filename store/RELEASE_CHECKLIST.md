# リリース準備チェックリスト（習慣ビンゴ）

最終更新: 2026-08-26

## リポジトリで完了済み

- [x] ストア掲載文ドラフト（`store/listing/`）
- [x] プライバシー / 利用規約 / サポート HTML（`apps/web/public/legal/`）
- [x] アイコン・Feature Graphic・スプラッシュ
- [x] Android debug ビルド / DeployGate スクリプト
- [x] Android リリース署名フロー（キー生成・AAB）
- [x] Data safety / App Privacy 下書き（`store/compliance-ja.md`）
- [x] リリースノート（`store/release-notes-ja.txt`）
- [x] セーフエリア対応（下部 UI）

## 人がやること（資格情報・ホスト・コンソール）

1. [ ] `ANDROID_KEYSTORE_PASSWORD='...' bash scripts/generate-android-keystore.sh` でキー作成・オフライン保管
2. [ ] Firebase Console に Android アプリ（`net.cosmojapan.habitbingo`）を追加し、SHA-1/256 を登録
3. [ ] `google-services.json` を `apps/web/android/app/` に配置（example を参照）
4. [ ] `apps/web/.env` に本番 Firebase Web 設定を記入
5. [ ] `public/legal/*.html` を `https://cosmojapan.net/apps/habitbingo/` 配下へデプロイ（privacy / terms / support）
6. [ ] Play Console / App Store Connect を作成し、掲載文・申告・アセットを転記
7. [ ] 実機スクショを確認（自動生成: `pnpm store:screenshots`）し、必要なら差し替え
8. [ ] `pnpm deploy:android`（DeployGate）または `pnpm deploy:android:aab`（Play）
9. [ ] iOS 提出する場合: `cd apps/web && pnpm exec cap add ios` のあと `store/ios/PrivacyInfo.xcprivacy` を `apps/web/ios/App/App/` へコピーし、Team ID を設定

## コマンド早見

```bash
pnpm icons:generate
pnpm store:screenshots
pnpm deploy:android          # debug APK → DeployGate（トークンがあれば）
pnpm deploy:android:aab      # 署名付き AAB
```
