import type { CSSProperties } from "react";

export function SyncConflictModal({
  onChooseCloud,
  onChooseLocal,
}: {
  onChooseCloud: () => void;
  onChooseLocal: () => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 200,
        background: "rgba(18,30,22,0.82)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "white",
          borderRadius: 16,
          padding: 20,
          width: "100%",
          maxWidth: 360,
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 800, color: "#253028" }}>同期の選択</div>
        <p style={{ fontSize: 13, color: "#7a9182", lineHeight: 1.6, margin: "10px 0 16px" }}>
          端末とクラウドの内容が異なります。どちらを残しますか？
        </p>
        <button type="button" onClick={onChooseCloud} style={btn(true)}>
          クラウドを使う
        </button>
        <button type="button" onClick={onChooseLocal} style={btn(false)}>
          この端末を使う
        </button>
      </div>
    </div>
  );
}

function btn(primary: boolean): CSSProperties {
  return {
    width: "100%",
    padding: "12px 0",
    marginBottom: 8,
    border: primary ? "none" : "1.5px solid #c5ddd0",
    borderRadius: 12,
    background: primary ? "linear-gradient(135deg, #6aaa8a, #4e8f70)" : "white",
    color: primary ? "white" : "#3c7259",
    fontWeight: 800,
    fontSize: 14,
    fontFamily: "inherit",
    cursor: "pointer",
  };
}
