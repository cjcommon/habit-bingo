import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: 14,
        border: "1px solid #e4efe8",
        padding: "12px 14px",
      }}
    >
      <div style={{ fontSize: 11, color: "#7a9182", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: "#253028", marginTop: 4 }}>
        {value}
      </div>
      {detail ? (
        <div style={{ fontSize: 11, color: "#7a9182", fontWeight: 600, marginTop: 4 }}>
          {detail}
        </div>
      ) : null}
    </div>
  );
}
