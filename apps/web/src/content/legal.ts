/**
 * ストア申請・アプリ内表示用の法務コンテンツ。
 * 公開HTML（public/legal/*.html）と内容を同期すること。
 * 公開URLは VITE_* で上書き可能。ホスト未デプロイ時は相対パスでアプリ内HTMLを参照。
 */
const PUBLIC_BASE =
  (import.meta.env.VITE_PUBLIC_LEGAL_BASE as string | undefined) ??
  "https://cosmojapan.net/apps/habitbingo";

export const LEGAL = {
  appName: "習慣ビンゴ",
  operator: "株式会社コスモジャパン",
  contactEmail: "privacy@cosmo-japan.net",
  packageName: "net.cosmojapan.habitbingo",
  /** ストア掲載・外部リンク用（ホストへ public/legal をデプロイ後に有効） */
  privacyUrl:
    (import.meta.env.VITE_PRIVACY_POLICY_URL as string | undefined) ??
    `${PUBLIC_BASE}/privacy`,
  termsUrl:
    (import.meta.env.VITE_TERMS_URL as string | undefined) ?? `${PUBLIC_BASE}/terms`,
  supportUrl:
    (import.meta.env.VITE_SUPPORT_URL as string | undefined) ?? `${PUBLIC_BASE}/support`,
  marketingUrl:
    (import.meta.env.VITE_MARKETING_URL as string | undefined) ?? PUBLIC_BASE,
  /** アプリ内フォールバック（オフライン・ホスト未公開時） */
  privacyPath: "/legal/privacy.html",
  termsPath: "/legal/terms.html",
  supportPath: "/legal/support.html",
  lastUpdated: "2026-08-26",
} as const;

export const PRIVACY_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. 取得する情報",
    body: [
      `${LEGAL.operator}（以下「当社」）は、スマートフォンアプリ「${LEGAL.appName}」（以下「本アプリ」、パッケージ名：${LEGAL.packageName}）における利用者情報の取扱いについて、本ポリシーを定めます。`,
      "本アプリでは、利用者が設定した習慣マス（ラベル・メモ・目標回数・カテゴリ等）、ビンゴ盤の達成記録、カレンダー用のスタンプ履歴、テンプレート、プロファイル、アプリ設定などを、利用者の端末内に保存します。",
      "Google アカウントによるログインを利用した場合、端末間の同期のため、Firebase Authentication（アカウント識別子・メールアドレス等）および Cloud Firestore（上記アプリデータ）に情報が保存されます。ログインしない場合、当社が本アプリ独自の仕組みによりこれらの情報を外部サーバーへ送信または保存することはありません。",
    ],
  },
  {
    title: "2. 利用目的",
    body: [
      "・習慣の記録、ビンゴ盤・カレンダーの表示、テンプレート・プロファイルの管理のため",
      "・本アプリの機能提供（スタンプ・リセット・履歴・統計・共有・リマインダー等）のため",
      "・ログイン時の端末間データ同期・復元のため",
      "・お問い合わせ対応、不具合調査、品質改善のため",
    ],
  },
  {
    title: "3. 端末内に保存される情報",
    body: [
      "習慣マス・スタンプ・履歴・テンプレート・設定・プロファイルなどは端末内に保存されます。アプリ削除や端末初期化により消去されることがあります。",
      "端末の紛失・故障等によるデータ損失について、重要な情報はエクスポート機能等で利用者ご自身でバックアップ・管理してください。",
    ],
  },
  {
    title: "4. クラウド同期・外部サービスについて",
    body: [
      "ログイン機能は Google Firebase（Authentication / Cloud Firestore）を利用します。同期に必要な範囲で Google LLC が情報を処理します。詳細は Google のプライバシーポリシーもご確認ください。",
      "ログインしていない状態では、利用者が入力した習慣データ等を、当社が本アプリ独自の仕組みで外部送信することはありません。",
    ],
  },
  {
    title: "5. 第三者提供・外部送信",
    body: [
      "法令に基づく場合を除き、当社は利用者の同意なく習慣記録・テンプレート等を第三者に販売・提供しません。",
      "クラウド同期を利用する場合、同期に必要な範囲で Firebase（Google）が情報を取得・処理します。取扱いは Google のポリシーに従います。",
    ],
  },
  {
    title: "6. データの削除",
    body: [
      "設定画面から、端末データの消去、端末とクラウド両方の消去、アカウント連携の削除を行えます。",
      "クラウドデータを消去した場合でも、端末内に残っているデータは別途消去が必要です。逆も同様です。",
    ],
  },
  {
    title: "7. 未成年の利用・情報管理",
    body: [
      "未成年の方は保護者の同意を得たうえでご利用ください。個人を特定できる情報の入力にはご注意ください。",
      "当社は合理的な範囲で安全管理措置を講じます。端末内データの管理は利用者の端末環境に依存します。",
    ],
  },
  {
    title: "8. 改定",
    body: [
      "法令や機能の変更に応じて本ポリシーを改定することがあります。重要な変更は本アプリ内または公開ページでお知らせします。",
    ],
  },
  {
    title: "9. お問い合わせ・事業者情報",
    body: [
      `事業者名: ${LEGAL.operator}`,
      `メール: ${LEGAL.contactEmail}`,
      `サポート: ${LEGAL.supportUrl}`,
    ],
  },
];

export const TERMS_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. 適用",
    body: [
      `本利用規約は、${LEGAL.operator}が提供する「${LEGAL.appName}」の利用条件を定めます。本アプリを利用した時点で本規約に同意したものとみなします。`,
    ],
  },
  {
    title: "2. サービス内容",
    body: [
      "本アプリは、ビンゴ形式で習慣を記録し、カレンダーや統計で振り返る個人向けツールです。予告なく機能の追加・変更・停止を行うことがあります。",
      "本アプリの記録・表示は娯楽・自己管理の参考用途であり、医療・投資・契約等の判断を保証するものではありません。",
      "本アプリは無料で提供します。将来広告や課金を導入する場合は、本規約およびプライバシーポリシーを更新のうえお知らせします。",
    ],
  },
  {
    title: "3. 禁止事項",
    body: [
      "・法令または公序良俗に反する行為",
      "・本アプリやサーバへの不正アクセス、過度な負荷、改変",
      "・他者のアカウントやデータの不正利用、同期・認証の妨害",
    ],
  },
  {
    title: "4. アカウント・同期",
    body: [
      "ログインおよびクラウド同期は任意です。同期を利用する場合、通信環境や Firebase の可用性に依存します。",
      "端末とクラウドで内容が異なる場合、利用者が選択した結果が優先されることがあります。重要なデータはエクスポートでバックアップしてください。",
    ],
  },
  {
    title: "5. 免責",
    body: [
      "本アプリの利用により生じた損害について、当社に故意または重過失がある場合を除き、責任を負いません。通信障害・端末不具合・外部サービス障害・データの消失や同期の不整合等による中断・損失についても同様です。",
    ],
  },
  {
    title: "6. 知的財産",
    body: [
      "本アプリのプログラム・デザイン・文言等の権利は当社または正当な権利者に帰属します。",
    ],
  },
  {
    title: "7. 規約の変更",
    body: [
      "当社は本規約を変更できます。変更後に本アプリを利用した場合、変更に同意したものとみなします。",
    ],
  },
  {
    title: "8. 準拠法",
    body: [
      "本規約は日本法に準拠し、紛争が生じた場合は当社所在地を管轄する裁判所を第一審の専属的合意管轄とします。",
    ],
  },
  {
    title: "9. お問い合わせ",
    body: [
      `事業者: ${LEGAL.operator}`,
      `メール: ${LEGAL.contactEmail}`,
      `サポート: ${LEGAL.supportUrl}`,
    ],
  },
];
