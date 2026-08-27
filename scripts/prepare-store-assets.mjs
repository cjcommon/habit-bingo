#!/usr/bin/env node
/**
 * Assemble store upload assets:
 * - icon-512.png
 * - feature-graphic-background.png / foreground.png / 1024x500 composite
 * - adaptive-foreground-1024.png (+ Android mipmaps)
 * Usage: node scripts/prepare-store-assets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "apps/web");
const BRAND = path.join(WEB, "brand");
const STORE = path.join(ROOT, "store/assets");

const MASTER = path.join(BRAND, "icon-1024.png");
const FORE_SRC = path.join(BRAND, "icon-foreground.png");
const FEATURE = path.join(BRAND, "feature-graphic.png");

async function write(buf, out) {
  await fs.promises.mkdir(path.dirname(out), { recursive: true });
  await fs.promises.writeFile(out, buf);
  console.log("wrote", path.relative(ROOT, out));
}

/** Adaptive foreground: keep content in center ~66% safe zone */
async function makeAdaptiveForeground(src, size) {
  const inner = Math.round(size * 0.62);
  const icon = await sharp(src)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  return sharp({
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
}

async function main() {
  if (!fs.existsSync(MASTER)) {
    console.error("Missing", MASTER);
    process.exit(1);
  }

  const fgScript = path.join(ROOT, "scripts/generate-feature-graphic.mjs");
  const fg = spawnSync(process.execPath, [fgScript], { stdio: "inherit", cwd: ROOT });
  if (fg.status !== 0) process.exit(fg.status ?? 1);

  // Play icon 512
  const icon512 = await sharp(MASTER).resize(512, 512, { fit: "cover" }).png().toBuffer();
  await write(icon512, path.join(STORE, "icon-512.png"));
  await write(icon512, path.join(WEB, "public/icons/icon-512.png"));
  await write(
    await sharp(MASTER).resize(192, 192, { fit: "cover" }).png().toBuffer(),
    path.join(WEB, "public/icons/icon-192.png"),
  );
  await write(
    await sharp(MASTER).resize(180, 180, { fit: "cover" }).png().toBuffer(),
    path.join(WEB, "public/apple-touch-icon.png"),
  );

  // Feature graphic layers（generate-feature-graphic.mjs が brand + store に出力済み）
  const feature = await sharp(FEATURE)
    .resize(1024, 500, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();
  await write(feature, path.join(WEB, "public/store/feature-graphic-1024x500.png"));
  await fs.promises.copyFile(FEATURE, path.join(WEB, "public/store/feature-graphic.png"));
  for (const [src, name] of [
    [path.join(BRAND, "feature-graphic-background.png"), "feature-graphic-background.png"],
    [path.join(BRAND, "feature-graphic-foreground.png"), "feature-graphic-foreground.png"],
  ]) {
    if (fs.existsSync(src)) {
      await write(await fs.promises.readFile(src), path.join(WEB, "public/store", name));
    }
  }

  // Adaptive foreground master + mipmaps
  const foreSrc = fs.existsSync(FORE_SRC) ? FORE_SRC : MASTER;
  const fore1024 = await makeAdaptiveForeground(foreSrc, 1024);
  await write(fore1024, path.join(STORE, "adaptive-foreground-1024.png"));
  await write(fore1024, path.join(BRAND, "icon-foreground.png"));

  const densities = [
    ["mdpi", 48, 108],
    ["hdpi", 72, 162],
    ["xhdpi", 96, 216],
    ["xxhdpi", 144, 324],
    ["xxxhdpi", 192, 432],
  ];
  const res = path.join(WEB, "android/app/src/main/res");

  // pet-diary 同様: drawable-nodpi（アダプティブアイコン背景画像）
  await write(
    await sharp(MASTER).png().toBuffer(),
    path.join(res, "drawable-nodpi/ic_launcher_background_image.png"),
  );

  for (const [name, legacy, fore] of densities) {
    const dir = path.join(res, `mipmap-${name}`);
    await write(
      await sharp(MASTER).resize(legacy, legacy, { fit: "cover" }).png().toBuffer(),
      path.join(dir, "ic_launcher.png"),
    );
    await write(
      await sharp(MASTER).resize(legacy, legacy, { fit: "cover" }).png().toBuffer(),
      path.join(dir, "ic_launcher_round.png"),
    );
    await write(await makeAdaptiveForeground(foreSrc, fore), path.join(dir, "ic_launcher_foreground.png"));
  }

  // Ensure adaptive XML + background color
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background_image"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  await fs.promises.writeFile(path.join(res, "mipmap-anydpi-v26/ic_launcher.xml"), adaptiveXml);
  await fs.promises.writeFile(
    path.join(res, "mipmap-anydpi-v26/ic_launcher_round.xml"),
    adaptiveXml,
  );
  await fs.promises.writeFile(
    path.join(res, "values/ic_launcher_background.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#3C7259</color>
</resources>
`,
  );
  console.log("Done store assets.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
