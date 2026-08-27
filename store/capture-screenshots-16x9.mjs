/**
 * 16:9 ストア用スクリーンショット（1920×1080）
 * pnpm store:screenshots:16x9
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = join(ROOT, "apps/web/dist");
const OUT = join(ROOT, "store/assets/screenshots-16x9");
const VIEWPORT = { width: 1920, height: 1080 };

function contentType(path) {
  switch (extname(path)) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".png":
      return "image/png";
    case ".webmanifest":
      return "application/manifest+json";
    default:
      return "application/octet-stream";
  }
}

async function ensureBuild() {
  await new Promise((resolvePromise, reject) => {
    const child = spawn("pnpm", ["--filter", "@habit-bingo/web", "build"], {
      cwd: ROOT,
      stdio: "inherit",
      shell: true,
    });
    child.on("exit", (code) => (code === 0 ? resolvePromise() : reject(new Error(`build ${code}`))));
  });
}

function startStaticServer() {
  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
      let filePath = join(DIST, urlPath === "/" ? "index.html" : urlPath);
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(DIST, "index.html");
      }
      res.writeHead(200, { "Content-Type": contentType(filePath) });
      createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolvePromise({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

function demoSeed() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  const dayKey = `${y}-${m}-${d}`;
  const monthKey = `${y}-${m}-01`;
  const tmp = new Date(today);
  const day = tmp.getDay();
  tmp.setDate(tmp.getDate() - ((day + 7) % 7));
  const weekKey = `${tmp.getFullYear()}-${String(tmp.getMonth() + 1).padStart(2, "0")}-${String(tmp.getDate()).padStart(2, "0")}`;
  const labels = [
    "水を飲む",
    "ストレッチ",
    "読書10分",
    "朝散歩",
    "フリー",
    "感謝を書く",
    "片付け",
    "早寝",
    "野菜を食べる",
  ];
  const cells = labels.map((label, i) => ({
    label,
    note: "",
    goal: 1,
    times: i <= 2 ? 1 : 0,
    category: i % 2 === 0 ? "health" : "mind",
    frozen: false,
  }));
  const stamps = { 0: dayKey, 1: dayKey, 2: dayKey };
  const id = "p-demo";
  return {
    version: 2,
    activeProfileId: id,
    profiles: [
      {
        id,
        name: "メイン",
        data: {
          habitsByPeriod: { daily: cells, weekly: cells, monthly: cells },
          stampsByPeriod: { daily: stamps, weekly: {}, monthly: {} },
          periodKeys: { daily: dayKey, weekly: weekKey, monthly: monthKey },
          dailyLog: { [dayKey]: [0, 1, 2] },
          settings: {
            size: 3,
            resetMode: "auto",
            freeSpace: true,
            reachNotify: false,
            theme: "sage",
            weekStart: 0,
            sound: false,
            haptic: false,
            targetLines: 1,
            difficulty: "easy",
            onboardingDone: true,
            reminders: { weekly: false, monthly: false },
            dailySlots: {
              morning: { enabled: false, hour: 8, minute: 0 },
              noon: { enabled: false, hour: 12, minute: 0 },
              night: { enabled: false, hour: 21, minute: 0 },
            },
            restDays: [],
          },
          lastReminderSent: {},
          boardHistory: [],
          userTemplates: [
            {
              id: "t1",
              name: "朝の習慣",
              cells: cells.map((c) => ({ ...c, times: 0 })),
            },
          ],
          dailySkips: {},
          achievements: { first_stamp: dayKey },
          lifetimeBingoLines: 0,
          updatedAt: Date.now(),
        },
      },
    ],
    updatedAt: Date.now(),
  };
}

async function shot(page, name) {
  const path = join(OUT, name);
  await page.screenshot({ path, type: "png" });
  console.log("wrote", path);
}

async function dismissOverlays(page) {
  const start = page.getByRole("button", { name: "はじめる" });
  if (await start.count()) {
    await start.first().click({ force: true });
    await page.waitForTimeout(400);
  }
  await page.locator("text=称号ゲット").click({ force: true }).catch(() => {});
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  await ensureBuild();
  const { server, base } = await startStaticServer();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const seed = demoSeed();

  try {
    await page.addInitScript((data) => {
      localStorage.setItem("habitbingo:v1", JSON.stringify(data));
    }, seed);

    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    await dismissOverlays(page);
    await shot(page, "01-home-16x9.png");

    const edit = page.getByRole("button", { name: /マスを編集/ });
    if (await edit.count()) {
      await edit.first().click({ force: true });
      await page.waitForTimeout(600);
      await shot(page, "02-edit-16x9.png");
      const back = page.getByRole("button", { name: /戻る|キャンセル/ });
      if (await back.count()) await back.first().click({ force: true });
      await page.waitForTimeout(400);
    }

    const stats = page.getByRole("button", { name: /統計/ });
    if (await stats.count()) {
      await stats.first().click({ force: true });
      await page.waitForTimeout(600);
      await shot(page, "03-stats-16x9.png");
      const back = page.getByRole("button", { name: /戻る/ });
      if (await back.count()) await back.first().click({ force: true });
      await page.waitForTimeout(400);
    }

    const gear = page.getByRole("button", { name: /設定/ });
    if (await gear.count()) {
      await gear.first().click({ force: true });
      await page.waitForTimeout(600);
      await shot(page, "04-settings-16x9.png");
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
