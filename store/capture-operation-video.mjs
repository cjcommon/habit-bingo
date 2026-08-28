/**
 * プレゼンテーション用の操作動画を収録。
 * pnpm store:video
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = join(ROOT, "apps/web/dist");
const OUT = join(ROOT, "store/videos");
const FINAL_VIDEO = join(OUT, "habit-bingo-operation-demo.webm");
const VIEWPORT = { width: 1280, height: 800 };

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
    const child = spawn("pnpm", ["build:web"], {
      cwd: ROOT,
      stdio: "inherit",
      shell: true,
    });
    child.on("exit", (code) =>
      code === 0 ? resolvePromise() : reject(new Error(`build ${code}`)),
    );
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

function dateKeys() {
  const today = new Date();
  const dayKey = today.toISOString().slice(0, 10);
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay());
  const weekKey = weekStart.toISOString().slice(0, 10);
  return { dayKey, weekKey, monthKey };
}

function demoSeed() {
  const { dayKey, weekKey, monthKey } = dateKeys();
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
  const cells = labels.map((label, index) => ({
    label,
    note: "",
    goal: 1,
    times: index < 3 ? 1 : 0,
    category: index % 2 === 0 ? "health" : "mind",
    frozen: false,
  }));
  const calendarStamps = [
    { period: "daily", index: 0, label: labels[0] },
    { period: "daily", index: 1, label: labels[1] },
    { period: "daily", index: 2, label: labels[2] },
    { period: "weekly", index: 0, label: labels[0] },
    { period: "monthly", index: 0, label: labels[0] },
  ];
  const goal = {
    targetLines: 1,
    difficulty: "easy",
    achievedAt: new Date().toISOString(),
  };
  const id = "p-demo";

  return {
    version: 2,
    activeProfileId: id,
    profiles: [
      {
        id,
        name: "プレゼン用デモ",
        data: {
          habitsByPeriod: {
            daily: cells,
            weekly: cells.map((cell) => ({ ...cell, times: 0 })),
            monthly: cells.map((cell) => ({ ...cell, times: 0 })),
          },
          stampsByPeriod: {
            daily: { 0: dayKey, 1: dayKey, 2: dayKey },
            weekly: {},
            monthly: {},
          },
          periodKeys: { daily: dayKey, weekly: weekKey, monthly: monthKey },
          dailyLog: { [dayKey]: [0, 1, 2] },
          periodLog: { [dayKey]: calendarStamps },
          goalAchievements: { [dayKey]: goal },
          periodGoalAchievements: {
            daily: { [dayKey]: goal },
            weekly: { [dayKey]: goal },
            monthly: { [dayKey]: goal },
          },
          settings: {
            size: 3,
            resetMode: "monthly",
            reminders: {
              daily: { enabled: false, time: "21:00" },
              weekly: { enabled: false, time: "18:00" },
              monthly: { enabled: false, time: "18:00" },
            },
            freeSpace: true,
            reachNotify: false,
            theme: "sage",
            weekStart: 0,
            feedbackSound: false,
            feedbackHaptic: false,
            targetLines: 1,
            restDays: [],
            dailySlots: {
              morning: { enabled: false, time: "08:00" },
              noon: { enabled: false, time: "12:30" },
              night: { enabled: false, time: "21:00" },
            },
            difficulty: "easy",
            onboardingDone: true,
          },
          lastReminderSent: {},
          boardHistory: [],
          userTemplates: [],
          dailySkips: {},
          achievements: { first_stamp: dayKey },
          lifetimeBingoLines: 1,
          updatedAt: Date.now(),
        },
      },
    ],
    updatedAt: Date.now(),
  };
}

async function pause(page, ms = 900) {
  await page.waitForTimeout(ms);
}

async function dismissCelebration(page) {
  const continueButton = page.getByRole("button", { name: "つづける" });
  if (await continueButton.count()) {
    await continueButton.first().click();
    await pause(page);
  }
}

async function clickHabit(page, label) {
  await page.getByText(label, { exact: true }).first().click();
  await pause(page, 650);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  await ensureBuild();
  const { server, base } = await startStaticServer();
  console.log(`serving ${base}`);
  const browser = await chromium.launch({ headless: true });
  console.log("browser launched");
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: OUT, size: VIEWPORT },
  });
  const page = await context.newPage();
  console.log("video page created");
  const seed = demoSeed();

  try {
    await page.addInitScript((data) => {
      localStorage.setItem("habitbingo:v1", JSON.stringify(data));
    }, seed);
    console.log("seed installed");
    // Google Fonts may keep networkidle open; the static app is ready at DOMContentLoaded.
    await page.goto(base, { waitUntil: "domcontentloaded" });
    console.log("app loaded");
    await pause(page, 1400);

    await page.getByRole("button", { name: "ウィークリー" }).click();
    await pause(page);
    await clickHabit(page, "水を飲む");
    await clickHabit(page, "ストレッチ");
    await clickHabit(page, "読書10分");
    await dismissCelebration(page);

    await page.getByRole("button", { name: "マンスリー" }).click();
    await pause(page);
    await clickHabit(page, "水を飲む");
    await clickHabit(page, "ストレッチ");
    await clickHabit(page, "読書10分");
    await dismissCelebration(page);

    await page.getByRole("button", { name: "デイリー" }).click();
    await pause(page);
    const calendarDay = page.locator(
      'button[title*="デイリー"][title*="ウィークリー"][title*="マンスリー"]',
    );
    if (await calendarDay.count()) {
      await calendarDay.first().click({ force: true });
      await pause(page, 1200);
      await page.mouse.click(10, 10);
      await pause(page);
    }
  } finally {
    await page.close();
    const videoPath = await page.video().path();
    await context.close();
    await browser.close();
    server.close();
    renameSync(videoPath, FINAL_VIDEO);
    console.log(`wrote ${FINAL_VIDEO}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
