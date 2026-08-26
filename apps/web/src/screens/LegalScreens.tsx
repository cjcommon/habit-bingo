import { ScreenHeader } from "../components/ScreenHeader";
import { ui } from "../theme";
import {
  LEGAL,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
} from "../content/legal";

function formatUpdated(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <LegalDocumentScreen
      title="プライバシーポリシー"
      updated={LEGAL.lastUpdated}
      sections={PRIVACY_SECTIONS}
      onBack={onBack}
    />
  );
}

export function TermsScreen({ onBack }: { onBack: () => void }) {
  return (
    <LegalDocumentScreen
      title="利用規約"
      updated={LEGAL.lastUpdated}
      sections={TERMS_SECTIONS}
      onBack={onBack}
    />
  );
}

export function SupportScreen({ onBack }: { onBack: () => void }) {
  return (
    <LegalDocumentScreen
      title="サポート"
      updated={LEGAL.lastUpdated}
      sections={[
        {
          title: "お問い合わせ",
          body: [
            "不具合・ご意見・データの取り扱いに関するご質問は、下記までご連絡ください。",
            `メール: ${LEGAL.contactEmail}`,
            `事業者: ${LEGAL.operator}`,
          ],
        },
        {
          title: "よくあるご質問",
          body: [
            "・データは端末内に保存されます。Google ログイン時のみクラウド同期します。",
            "・データ削除は設定の「データ削除」から端末／クラウド／アカウント連携を操作できます。",
            "・バックアップは設定の「データを書き出す」で JSON を保存できます。",
            "・現時点では広告・アプリ内課金はありません（無料）。",
          ],
        },
        {
          title: "公開ページ",
          body: [
            `サポート: ${LEGAL.supportUrl}`,
            `プライバシー: ${LEGAL.privacyUrl}`,
            `利用規約: ${LEGAL.termsUrl}`,
          ],
        },
      ]}
      onBack={onBack}
    />
  );
}

/** プライバシーポリシー／利用規約の共通レイアウト（ビンゴアプリのテーマに合わせる） */
function LegalDocumentScreen({
  title,
  updated,
  sections,
  onBack,
}: {
  title: string;
  updated: string;
  sections: { title: string; body: string[] }[];
  onBack: () => void;
}) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <ScreenHeader title={title} onBack={onBack} />
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px 20px 32px",
          background: "linear-gradient(180deg, var(--sage-50) 0%, #ffffff 48%)",
          fontFamily: ui.font,
        }}
      >
        <p
          style={{
            margin: "0 0 18px",
            fontSize: 12,
            fontWeight: 700,
            color: ui.muted,
          }}
        >
          最終更新日: {formatUpdated(updated)}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {sections.map((section) => (
            <section
              key={section.title}
              style={{
                padding: "16px 16px 14px",
                borderRadius: 16,
                border: `1px solid ${ui.border}`,
                background: ui.surface,
                boxShadow: "0 4px 14px rgba(37, 48, 40, 0.04)",
              }}
            >
              <h2
                style={{
                  margin: "0 0 10px",
                  paddingBottom: 8,
                  borderBottom: `1px solid ${ui.lineHl}`,
                  fontSize: 14,
                  fontWeight: 800,
                  color: ui.text,
                  lineHeight: 1.45,
                }}
              >
                {section.title}
              </h2>
              {section.body.map((paragraph, i) => (
                <p
                  key={`${section.title}-${i}`}
                  style={{
                    margin: i === section.body.length - 1 ? 0 : "0 0 8px",
                    fontSize: 13,
                    lineHeight: 1.75,
                    color: ui.textBody,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
