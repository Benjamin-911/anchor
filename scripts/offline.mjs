/**
 * Dev-only offline check against the production build.
 *
 *   npm run build
 *   npx next start -p 3100
 *   node scripts/offline.mjs
 *
 * Point it at the live site instead with BASE_URL=https://your-app.vercel.app.
 * Loads the app once so the service worker can cache the shell and chunks,
 * cuts the network at the browser level, reloads, and checks the real screens
 * still work. Writes screenshots/13-offline.png.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PORT = 9336;
const OUT = path.join(process.cwd(), "screenshots");
const PROFILE = path.join(process.env.TEMP ?? ".", "anchor-offline-profile");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const child = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function waitForChrome() {
  for (let i = 0; i < 120; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return;
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 0;
    const pending = new Map();

    ws.onopen = () => resolve({ send });
    ws.onerror = () => reject(new Error("WebSocket failed"));
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
    };

    function send(method, params = {}) {
      return new Promise((res, rej) => {
        const id = ++nextId;
        pending.set(id, { resolve: res, reject: rej });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }
  });
}

async function evaluate(send, expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.text);
  return result.value;
}

let failures = 0;
function check(label, ok, detail = "") {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

try {
  await waitForChrome();
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("No page target");

  const { send } = await connect(page.webSocketDebuggerUrl);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  // First load: install the worker and let it cache the shell and chunks.
  await send("Page.navigate", { url: `${BASE}/?demo=1#/today` });
  await sleep(2500);

  let controlled = false;
  for (let i = 0; i < 25 && !controlled; i += 1) {
    controlled = await evaluate(send, "Boolean(navigator.serviceWorker.controller)");
    if (!controlled) await sleep(400);
  }
  check("service worker controls the page", controlled);

  const onlineText = await evaluate(send, "document.body.innerText");
  check("online: Today renders the sample course", onlineText.includes("Cell structure"));

  // A second load makes sure every chunk the first screen needs is in the cache.
  await send("Page.reload");
  await sleep(1800);

  await send("Network.emulateNetworkConditions", {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
    connectionType: "none",
  });

  await send("Page.reload");
  await sleep(2200);

  const text = await evaluate(send, "document.body.innerText");
  check("offline: document still loads", text.length > 0);
  check("offline: Today still shows the course", text.includes("Cell structure"));
  check("offline: says so honestly", text.includes("Offline."));
  check(
    "offline: saved data survived",
    await evaluate(send, "Boolean(localStorage.getItem('anchor:course'))"),
  );

  // Hash navigation needs no network at all; prove the whole shell is live.
  await evaluate(send, "location.hash = '#/gaps'");
  await sleep(900);
  const gapsText = await evaluate(send, "document.body.innerText");
  check("offline: Gaps screen opens", gapsText.includes("Gaps"));

  await evaluate(send, "location.hash = '#/today'");
  await sleep(700);

  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(OUT, "13-offline.png"), Buffer.from(data, "base64"));
  console.log("  shot 13-offline.png");
} finally {
  child.kill();
}

if (failures > 0) {
  console.error(`\n${failures} offline check(s) failed`);
  process.exit(1);
}
console.log("\nAll offline checks passed");
