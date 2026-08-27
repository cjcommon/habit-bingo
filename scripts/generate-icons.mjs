#!/usr/bin/env node
/**
 * Generate PWA / Android launcher / splash / store assets from brand masters.
 * Sources: apps/web/brand/icon-1024.png, icon-foreground.png, feature-graphic.png
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "apps/web");
const BRAND = path.join(WEB, "brand");
const SAGE = "#3c7259";
const SAGE_SOFT = "#eef6f1";

const MASTER = path.join(BRAND, "icon-1024.png");
const FORE = path.join(BRAND, "icon-foreground.png");
const FEATURE = path.join(BRAND, "feature-graphic.png");
const FEATURE_BG = path.join(BRAND, "feature-graphic-background.png");
const FEATURE_FG = path.join(BRAND, "feature-graphic-foreground.png");

async function ensureDir(dir) {
  await fs.promises.mkdir(dir, { recursive: true });
}

async function writePng(buf, out) {
  await ensureDir(path.dirname(out));
  await fs.promises.writeFile(out, buf);
  console.log("wrote", path.relative(ROOT, out));
}

async function resizeCover(src, size, out) {
  const buf = await sharp(src)
    .resize(size, size, { fit: "cover" })
    .png()
    .toBuffer();
  await writePng(buf, out);
}

/** Adaptive foreground: content in center ~66% with transparent padding */
async function makeAdaptiveForeground(src, size, out) {
  const inner = Math.round(size * 0.66);
  const icon = await sharp(src)
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const buf = await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: icon, gravity: "centre" }])
    .png()
    .toBuffer();
  await writePng(buf, out);
}

async function makeSplash(src, w, h, out, bg = SAGE_SOFT) {
  const iconSize = Math.round(Math.min(w, h) * 0.36);
  const icon = await sharp(src)
    .resize(iconSize, iconSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const buf = await sharp({
    create: {
      width: w,
      height: h,
      channels: 3,
      background: bg,
    },
  })
    .composite([{ input: icon, gravity: "centre" }])
    .png()
    .toBuffer();
  await writePng(buf, out);
}

async function main() {
  for (const f of [MASTER, FORE]) {
    if (!fs.existsSync(f)) {
      console.error("Missing brand asset:", f);
      process.exit(1);
    }
  }
  if (!fs.existsSync(FEATURE)) {
    console.error("Missing feature-graphic.png — run: node scripts/generate-feature-graphic.mjs");
    process.exit(1);
  }

  // PWA
  await resizeCover(MASTER, 192, path.join(WEB, "public/icons/icon-192.png"));
  await resizeCover(MASTER, 512, path.join(WEB, "public/icons/icon-512.png"));
  await resizeCover(MASTER, 180, path.join(WEB, "public/apple-touch-icon.png"));
  await resizeCover(MASTER, 32, path.join(WEB, "public/favicon-32.png"));
  await resizeCover(MASTER, 1024, path.join(WEB, "public/app-icon.png"));

  // Store（合成済み feature-graphic.png を 1024×500 に）
  const featureBuf = await sharp(FEATURE)
    .resize(1024, 500, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();
  await writePng(featureBuf, path.join(WEB, "public/store/feature-graphic-1024x500.png"));
  await fs.promises.copyFile(FEATURE, path.join(WEB, "public/store/feature-graphic.png"));
  if (fs.existsSync(FEATURE_BG)) {
    await fs.promises.copyFile(
      FEATURE_BG,
      path.join(WEB, "public/store/feature-graphic-background.png"),
    );
  }
  if (fs.existsSync(FEATURE_FG)) {
    await fs.promises.copyFile(
      FEATURE_FG,
      path.join(WEB, "public/store/feature-graphic-foreground.png"),
    );
  }

  // Android launcher densities (legacy full icons)
  const densities = [
    ["mdpi", 48, 108],
    ["hdpi", 72, 162],
    ["xhdpi", 96, 216],
    ["xxhdpi", 144, 324],
    ["xxxhdpi", 192, 432],
  ];
  const res = path.join(WEB, "android/app/src/main/res");

  // pet-diary 同様: drawable-nodpi に背景画像（アダプティブアイコン用）
  const nodpiDir = path.join(res, "drawable-nodpi");
  await writePng(
    await sharp(MASTER).png().toBuffer(),
    path.join(nodpiDir, "ic_launcher_background_image.png"),
  );
  for (const [name, legacy, fore] of densities) {
    const dir = path.join(res, `mipmap-${name}`);
    await resizeCover(MASTER, legacy, path.join(dir, "ic_launcher.png"));
    await resizeCover(MASTER, legacy, path.join(dir, "ic_launcher_round.png"));
    await makeAdaptiveForeground(FORE, fore, path.join(dir, "ic_launcher_foreground.png"));
  }

  // Splash screens
  await makeSplash(MASTER, 480, 320, path.join(res, "drawable/splash.png"));
  const splashSpecs = [
    ["drawable-port-mdpi", 320, 480],
    ["drawable-port-hdpi", 480, 800],
    ["drawable-port-xhdpi", 720, 1280],
    ["drawable-port-xxhdpi", 960, 1600],
    ["drawable-port-xxxhdpi", 1280, 1920],
    ["drawable-land-mdpi", 480, 320],
    ["drawable-land-hdpi", 800, 480],
    ["drawable-land-xhdpi", 1280, 720],
    ["drawable-land-xxhdpi", 1600, 960],
    ["drawable-land-xxxhdpi", 1920, 1280],
  ];
  for (const [folder, w, h] of splashSpecs) {
    await makeSplash(MASTER, w, h, path.join(res, folder, "splash.png"));
  }

  // Adaptive icon XML — pet-diary 同様に背景画像を参照
  const anydpiDir = path.join(res, "mipmap-anydpi-v26");
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background_image"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  await fs.promises.writeFile(path.join(anydpiDir, "ic_launcher.xml"), adaptiveXml);
  await fs.promises.writeFile(path.join(anydpiDir, "ic_launcher_round.xml"), adaptiveXml);
  console.log("wrote", path.relative(ROOT, path.join(anydpiDir, "ic_launcher.xml")));

  // Keep a vector-ish SVG source for design edits
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="習慣ビンゴ">
  <rect width="1024" height="1024" fill="${SAGE}"/>
  <g fill="#b6ddc8">
    ${[0, 1, 2]
      .flatMap((r) =>
        [0, 1, 2].map((c) => {
          const stamped = (r === c);
          const x = 176 + c * 232;
          const y = 176 + r * 232;
          const fill = stamped ? "#e8714a" : "#b6ddc8";
          return `<rect x="${x}" y="${y}" width="200" height="200" rx="44" fill="${fill}"/>${
            stamped
              ? `<path d="M${x + 52} ${y + 108} L${x + 88} ${y + 144} L${x + 152} ${y + 68}" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`
              : ""
          }`;
        }),
      )
      .join("\n    ")}
  </g>
</svg>
`;
  await fs.promises.writeFile(path.join(BRAND, "icon.svg"), svg);
  console.log("wrote", path.relative(ROOT, path.join(BRAND, "icon.svg")));
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
