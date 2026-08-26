import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE, isBoardSize } from "@habit-bingo/types";
import { normalizeCell, padCells, type HabitCell } from "./storage";

export type TemplateSharePayload = {
  v: 1;
  name: string;
  size: BoardSize;
  cells: Array<{
    label: string;
    note: string;
    goal: number;
    category: HabitCell["category"];
    frozen: boolean;
  }>;
};

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const bin = atob(padded + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function encodeTemplateShare(
  name: string,
  cells: HabitCell[],
  size: BoardSize = BOARD_SIZE,
): string {
  const payload: TemplateSharePayload = {
    v: 1,
    name: name.trim() || "テンプレート",
    size,
    cells: padCells(cells, size).map((c) => ({
      label: c.label,
      note: c.note,
      goal: c.goal,
      category: c.category,
      frozen: c.frozen,
    })),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return `HB1.${toBase64Url(bytes)}`;
}

export function decodeTemplateShare(code: string): {
  name: string;
  size: BoardSize;
  cells: HabitCell[];
} {
  const trimmed = code.trim();
  const body = trimmed.startsWith("HB1.") ? trimmed.slice(4) : trimmed;
  let parsed: unknown;
  try {
    const json = new TextDecoder().decode(fromBase64Url(body));
    parsed = JSON.parse(json);
  } catch {
    throw new Error("共有コードを読み取れませんでした");
  }
  const rec = parsed as Partial<TemplateSharePayload>;
  if (!rec || rec.v !== 1 || !Array.isArray(rec.cells)) {
    throw new Error("無効なテンプレート共有コードです");
  }
  const size = isBoardSize(rec.size) ? rec.size : BOARD_SIZE;
  const cells = padCells(
    rec.cells.map((c) =>
      normalizeCell({
        label: c.label ?? "",
        note: c.note ?? "",
        goal: c.goal ?? 0,
        category: c.category ?? null,
        frozen: Boolean(c.frozen),
        times: 0,
      }),
    ),
    size,
  );
  return {
    name: typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : "インポート",
    size,
    cells,
  };
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}
