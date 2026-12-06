// Takes README screenshots with your installed Chrome via puppeteer-core.
// Usage: start the app (npm run dev / npm start), then: npm run screenshots
// Optional: BOOKING_REF=BKM-XXXXXX to also capture a confirmation page.
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.cwd(), "docs", "screenshots");
mkdirSync(OUT, { recursive: true });

const chrome =
  process.env.CHROME_PATH ??
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
if (!chrome) throw new Error("No Chrome found — set CHROME_PATH");

const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// clicks the first button whose text matches, optionally only enabled ones
const clickButton = (page, pattern, nth = 0) =>
  page.evaluate(
    (src, nth) => {
      const re = new RegExp(src);
      const btns = [...document.querySelectorAll("button")].filter((b) => !b.disabled && re.test(b.textContent ?? ""));
      btns[Math.min(nth, btns.length - 1)]?.click();
      return btns.length;
    },
    pattern,
    nth,
  );

async function pickSlot(page) {
  await clickButton(page, "^Mon"); // Monday chip
  await sleep(3000); // slots load
  await clickButton(page, "(AM|PM)$", 2); // third free time
  await sleep(1200);
}

const shots = [
  { name: "home-mobile", url: "/", view: MOBILE, wait: 5500 },
  { name: "home-desktop", url: "/", view: DESKTOP, wait: 5500 },
  { name: "business-mobile", url: "/b/fade-republic", view: MOBILE, wait: 3500 },
  { name: "business-desktop", url: "/b/fade-republic", view: DESKTOP, wait: 3500 },
  { name: "book-mobile", url: "/b/fade-republic/book", view: MOBILE, wait: 500, action: pickSlot },
  ...(process.env.BOOKING_REF
    ? [{ name: "confirmed-mobile", url: `/booking/${process.env.BOOKING_REF}`, view: MOBILE, wait: 2500 }]
    : []),
];

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });
try {
  for (const s of shots) {
    const page = await browser.newPage();
    await page.setViewport(s.view);
    await page.goto(BASE + s.url, { waitUntil: "networkidle0", timeout: 90_000 });
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }); // hide the dev badge
    if (s.action) await s.action(page);
    await sleep(s.wait);
    const file = path.join(OUT, `${s.name}.png`);
    await page.screenshot({ path: file });
    await page.close();
    console.log("✓", path.relative(process.cwd(), file));
  }
} finally {
  await browser.close();
}
