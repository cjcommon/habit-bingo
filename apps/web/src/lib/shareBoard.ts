import type { BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE, cellCount, freeIndexFor, HABIT_CATEGORY_COLOR } from "@habit-bingo/types";
import type { CellStamps, HabitCell } from "./storage";

export type ShareBoardInput = {
  title: string;
  subtitle?: string;
  habits: HabitCell[];
  stamps: CellStamps;
  boardSize?: BoardSize;
  freeSpace?: boolean;
  highlightLine?: number[];
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Draw habit bingo board to canvas (no external deps). */
export function drawBoardCanvas(input: ShareBoardInput): HTMLCanvasElement {
  const size = input.boardSize ?? BOARD_SIZE;
  const total = cellCount(size);
  const freeIdx = freeIndexFor(size);
  const pad = 28;
  const headerH = 96;
  const footerH = 48;
  const gap = 10;
  const boardW = 540;
  const cell = (boardW - gap * (size - 1)) / size;
  const boardH = boardW;
  const width = boardW + pad * 2;
  const height = headerH + boardH + footerH + pad;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas が使えません");

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#e8f5ed");
  grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#253028";
  ctx.font = "800 28px system-ui, sans-serif";
  ctx.fillText(input.title, pad, 48);
  if (input.subtitle) {
    ctx.fillStyle = "#7a9182";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText(input.subtitle, pad, 74);
  }

  const ox = pad;
  const oy = headerH;
  const highlight = new Set(input.highlightLine ?? []);

  for (let i = 0; i < total; i++) {
    const col = i % size;
    const row = Math.floor(i / size);
    const x = ox + col * (cell + gap);
    const y = oy + row * (cell + gap);
    const habit = input.habits[i];
    const isFree = Boolean(input.freeSpace && freeIdx != null && i === freeIdx);
    const stamped = isFree || i in input.stamps;
    const cat = habit?.category ? HABIT_CATEGORY_COLOR[habit.category] : null;

    ctx.fillStyle = isFree
      ? "#3c7259"
      : highlight.has(i)
        ? "#edf9f2"
        : stamped
          ? "#ffffff"
          : "#ffffff";
    roundRect(ctx, x, y, cell, cell, 14);
    ctx.fill();
    ctx.strokeStyle = cat ?? (isFree ? "#3c7259" : highlight.has(i) ? "#8ec4a8" : "#d4e8dc");
    ctx.lineWidth = 2;
    ctx.stroke();

    if (stamped && !isFree) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      const r = cell * 0.34;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = cat ?? "rgba(232,113,74,0.88)";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.max(11, cell * 0.14)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = (habit?.label || "").slice(0, 6);
      ctx.fillText(label, cx, cy);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    } else {
      ctx.fillStyle = isFree ? "#ffffff" : "#3d5046";
      ctx.font = `700 ${Math.max(12, cell * 0.15)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = isFree ? "FREE" : (habit?.label || "").slice(0, 8);
      ctx.fillText(label, x + cell / 2, y + cell / 2);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
  }

  ctx.fillStyle = "#a8bfb4";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.fillText("習慣ビンゴ", pad, height - 20);
  return canvas;
}

export async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("画像の作成に失敗しました"));
      else resolve(blob);
    }, "image/png");
  });
}

export async function shareBoardImage(input: ShareBoardInput): Promise<"shared" | "downloaded"> {
  const canvas = drawBoardCanvas(input);
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], `habit-bingo-${Date.now()}.png`, { type: "image/png" });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };

  if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        title: input.title,
        text: input.subtitle ?? "習慣ビンゴ",
        files: [file],
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "shared";
      }
      // fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(url);
  return "downloaded";
}
