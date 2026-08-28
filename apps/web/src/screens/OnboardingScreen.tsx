import { useState } from "react";
import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZES } from "@habit-bingo/types";
import { TEMPLATES } from "../constants";

const STEPS = ["welcome", "size", "template", "sync"] as const;
type Step = (typeof STEPS)[number];

export function OnboardingScreen({
  syncConfigured,
  onComplete,
}: {
  syncConfigured: boolean;
  onComplete: (opts: {
    size: BoardSize;
    templateName: string | null;
  }) => void;
}) {
  const [step, setStep] = useState<Step>("welcome");
  const [size, setSize] = useState<BoardSize>(3);
  const [templateName, setTemplateName] = useState<string | null>(null);
  const stepIndex = STEPS.indexOf(step);

  function next() {
    const i = STEPS.indexOf(step);
    if (i < STEPS.length - 1) setStep(STEPS[i + 1]);
    else onComplete({ size, templateName });
  }

  function back() {
    const i = STEPS.indexOf(step);
    if (i > 0) setStep(STEPS[i - 1]);
  }

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        background: "linear-gradient(180deg, #e8f5ed 0%, #f7fbf8 40%, #ffffff 100%)",
        padding: "calc(28px + var(--app-safe-top)) 22px 24px",
        minHeight: 0,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 800, color: "#a8bfb4", marginBottom: 18 }}>
        はじめかた {stepIndex + 1} / {STEPS.length}
      </div>

      {step === "welcome" && (
        <>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#253028", lineHeight: 1.25 }}>
            習慣ビンゴへ
            <br />
            ようこそ
          </div>
          <p style={{ fontSize: 14, color: "#7a9182", lineHeight: 1.6, marginTop: 14 }}>
            マスにスタンプするとカレンダーにも残ります。まずは盤の大きさやテンプレートを選びましょう。
          </p>
        </>
      )}

      {step === "size" && (
        <>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#253028" }}>盤サイズ</div>
          <p style={{ fontSize: 13, color: "#7a9182", marginTop: 8, lineHeight: 1.5 }}>
            あとから設定で変更できます。まずは 3×3 がおすすめです。
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
            {BOARD_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: size === s ? "none" : "1.5px solid #c5ddd0",
                  background: size === s ? "#6aaa8a" : "white",
                  color: size === s ? "white" : "#3c7259",
                  fontWeight: 800,
                  fontSize: 15,
                  fontFamily: "inherit",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {s}×{s}（{s * s}マス）
              </button>
            ))}
          </div>
        </>
      )}

      {step === "template" && (
        <>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#253028" }}>テンプレート</div>
          <p style={{ fontSize: 13, color: "#7a9182", marginTop: 8, lineHeight: 1.5 }}>
            用意した項目からランダムにマスへ入れます。スキップもできます。あとからマス編集・設定で変更できます。
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
            <button
              type="button"
              onClick={() => setTemplateName(null)}
              style={tplBtn(templateName === null)}
            >
              そのまま（標準の習慣）
            </button>
            {Object.keys(TEMPLATES).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setTemplateName(name)}
                style={tplBtn(templateName === name)}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}

      {step === "sync" && (
        <>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#253028" }}>端末同期</div>
          <p style={{ fontSize: 13, color: "#7a9182", marginTop: 8, lineHeight: 1.5 }}>
            {syncConfigured
              ? "設定から Google でログインすると、機種変後もビンゴとカレンダーを復元できます。あとからでも大丈夫です。"
              : "Firebase を設定すると Google ログインで同期できます。今は端末だけでも使えます。"}
          </p>
          <div
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 14,
              background: "white",
              border: "1px solid #e4efe8",
              fontSize: 13,
              color: "#3d5046",
              lineHeight: 1.6,
              fontWeight: 600,
            }}
          >
            ヒント: 設定 → 難易度で「やさしい／ふつう／むずかしい」を一括変更できます（フリーマスの有無と目標ライン数が変わります）。マスは「今日休み」にできます。
          </div>
        </>
      )}

      <div style={{ flex: 1 }} />

      <div style={{ display: "flex", gap: 10 }}>
        {stepIndex > 0 && (
          <button type="button" onClick={back} style={secondaryBtn}>
            戻る
          </button>
        )}
        <button type="button" onClick={next} style={primaryBtn}>
          {step === "sync" ? "はじめる" : "つぎへ"}
        </button>
      </div>
    </div>
  );
}

function tplBtn(active: boolean): React.CSSProperties {
  return {
    padding: "14px 16px",
    borderRadius: 14,
    border: active ? "none" : "1.5px solid #c5ddd0",
    background: active ? "#6aaa8a" : "white",
    color: active ? "white" : "#3c7259",
    fontWeight: 800,
    fontSize: 15,
    fontFamily: "inherit",
    cursor: "pointer",
    textAlign: "left",
  };
}

const primaryBtn: React.CSSProperties = {
  flex: 1,
  padding: "14px 0",
  border: "none",
  borderRadius: 14,
  background: "linear-gradient(135deg, #6aaa8a, #4e8f70)",
  color: "white",
  fontWeight: 800,
  fontSize: 15,
  fontFamily: "inherit",
  cursor: "pointer",
};

const secondaryBtn: React.CSSProperties = {
  padding: "14px 18px",
  border: "1.5px solid #c5ddd0",
  borderRadius: 14,
  background: "white",
  color: "#3c7259",
  fontWeight: 800,
  fontSize: 15,
  fontFamily: "inherit",
  cursor: "pointer",
};
