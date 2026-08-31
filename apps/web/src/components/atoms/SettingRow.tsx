import type { CSSProperties, ReactNode } from "react";
import { ui } from "../../theme";

export function SettingRow({
  children,
  withBorder = false,
  style,
}: {
  children: ReactNode;
  withBorder?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: ui.surface,
        display: "flex",
        alignItems: "center",
        padding: "14px 20px",
        gap: 14,
        ...(withBorder ? { borderTop: "1px solid #f2f8f4" } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
