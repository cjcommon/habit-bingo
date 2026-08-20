import type { ReactNode } from "react";
import { styles } from "../theme";
import { IconChevL } from "./Icons";

export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div style={styles.headerBar}>
      <button type="button" onClick={onBack} style={styles.headerBack}>
        <IconChevL size={18} /> 戻る
      </button>
      <span style={styles.headerTitle}>{title}</span>
      {right ?? <div style={{ width: 60 }} />}
    </div>
  );
}
