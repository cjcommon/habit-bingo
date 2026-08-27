#!/usr/bin/env node
/**
 * Feature Graphic を背景（アイコン）＋透過前景の2レイヤーで生成する。
 * - feature-graphic-background.png … アイコンを背景に使用（1024×500）
 * - feature-graphic-foreground.png … 背景なし透過 PNG（1024×500）
 * - feature-graphic-1024x500.png … 合成結果
 *
 * Usage: node scripts/generate-feature-graphic.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "apps/web");
const BRAND = path.join(WEB, "brand");
const STORE = path.join(ROOT, "store/assets");

const W = 1024;
const H = 500;
const ICON = path.join(BRAND, "icon-1024.png");
const ICON_FORE = path.join(BRAND, "icon-foreground.png");

const OUT = {
  background: [
    path.join(BRAND, "feature-graphic-background.png"),
    path.join(STORE, "feature-graphic-background.png"),
  ],
  foreground: [
    path.join(BRAND, "feature-graphic-foreground.png"),
    path.join(STORE, "feature-graphic-foreground.png"),
  ],
  composite: [
    path.join(BRAND, "feature-graphic.png"),
    path.join(STORE, "feature-graphic-1024x500.png"),
    path.join(WEB, "public/store/feature-graphic-1024x500.png"),
    path.join(WEB, "public/store/feature-graphic.png"),
  ],
};

async function writeAll(buf, paths) {
  for (const out of paths) {
    await fs.promises.mkdir(path.dirname(out), { recursive: true });
    await fs.promises.writeFile(out, buf);
    console.log("wrote", path.relative(ROOT, out));
  }
}

/** アイコンを背景にした 1024×500 */
async function makeBackground(iconPath) {
  const base = await sharp(iconPath)
    .resize(W, H, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();

  // 左側にコピー用スペース、右にアイコン — グラデで文字領域を確保
  const overlaySvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#eef6f1" stop-opacity="0.96"/>
        <stop offset="42%" stop-color="#eef6f1" stop-opacity="0.88"/>
        <stop offset="68%" stop-color="#eef6f1" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#eef6f1" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
  </svg>`);

  return sharp(base)
    .composite([{ input: overlaySvg, blend: "over" }])
    .png()
    .toBuffer();
}

/** 透過前景: 左に前景アイコン + タイトル文案 */
async function makeForeground(forePath) {
  const iconSize = 240;
  const icon = await sharp(forePath)
    .resize(iconSize, iconSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const textSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <text x="340" y="210" font-family="Hiragino Sans, Hiragino Kaku Gothic ProN, sans-serif"
      font-size="72" font-weight="800" fill="#253028">習慣ビンゴ</text>
    <text x="342" y="268" font-family="Hiragino Sans, Hiragino Kaku Gothic ProN, sans-serif"
      font-size="28" font-weight="600" fill="#3c7259">ビンゴで続く、毎日の習慣</text>
    <text x="342" y="318" font-family="Hiragino Sans, Hiragino Kaku Gothic ProN, sans-serif"
      font-size="22" font-weight="500" fill="#7a9182">スタンプ · カレンダー · デイリー/週/月</text>
  </svg>`);

  const textLayer = await sharp(textSvg).png().toBuffer();

  return sharp({
    create: {
      width: W,
      height: H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: icon, left: 64, top: Math.round((H - iconSize) / 2) },
      { input: textLayer, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
}

async function main() {
  for (const f of [ICON, ICON_FORE]) {
    if (!fs.existsSync(f)) {
      console.error("Missing:", f);
      process.exit(1);
    }
  }

  const background = await makeBackground(ICON);
  const foreground = await makeForeground(ICON_FORE);
  const composite = await sharp(background)
    .composite([{ input: foreground, blend: "over" }])
    .png()
    .toBuffer();

  await writeAll(background, OUT.background);
  await writeAll(foreground, OUT.foreground);
  await writeAll(composite, OUT.composite);
  console.log("Done feature graphic layers.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
