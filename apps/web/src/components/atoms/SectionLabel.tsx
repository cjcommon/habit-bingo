import type { CSSProperties, ReactNode } from "react";
import { ui } from "../../theme";

export function SectionLabel({
  children,
  tone = "muted",
  style,
}: {
  children: ReactNode;
  tone?: "muted" | "danger";
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        padding: "18px 20px 8px",
        fontSize: 11,
        fontWeight: 800,
        color: tone === "danger" ? ui.coralDark : ui.faint,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
