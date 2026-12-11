/**
 * Dev-only accessibility audit with axe-core.
 *
 *   npx next start -p 3100      # a built app, so behaviour matches deployment
 *   node scripts/a11y.mjs
 *
 * Scans the screens a judge or learner reaches without setup. Review and a
 * populated plan need in-app state, so they are covered by hand in shots.mjs.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PORT = 9338;
const PROFILE = path.join(process.env.TEMP ?? ".", "anchor-a11y-profile");
const AXE = fs.readFileSync(path.join("node_modules", "axe-core", "axe.min.js"), "utf8");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ROUTES = [
  { name: "welcome", url: `${BASE}/` },
  { name: "today", url: `${BASE}/?demo=1#/today` },
  { name: "session", url: `${BASE}/?demo=1#/session` },
  { name: "gaps (empty)", url: `${BASE}/?demo=1#/gaps` },
  { name: "plan (empty)", url: `${BASE}/?demo=1#/plan` },
  { name: "syllabus", url: `${BASE}/?demo=1#/syllabus` },
  { name: "recap", url: `${BASE}/?demo=1#/recap` },
  { name: "add syllabus", url: `${BASE}/?demo=1#/add` },
];

fs.rmSync(PROFILE, { recursive: true, force: true });

const child = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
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
      const promise = new Promise((res, rej) => {
        const id = ++nextId;
        pending.set(id, { resolve: res, reject: rej });
        ws.send(JSON.stringify({ id, method, params }));
      });
      return promise;
    }
  });
}

let total = 0;

try {
  await waitForChrome();
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("No page target");

  const { send } = await connect(page.webSocketDebuggerUrl);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  async function act(expression) {
    const { exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.text ?? "page action failed");
  }

  async function scan(name) {
    // Each navigation resets the JS context, so axe has to be injected again.
    await send("Runtime.evaluate", { expression: AXE });
    await sleep(150);

    const { result: remote, exceptionDetails } = await send("Runtime.evaluate", {
      expression: `axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }
      })`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.text);
    if (!remote.value) throw new Error("axe returned no value");

    const violations = remote.value.violations;
    total += violations.length;
    console.log(`${violations.length === 0 ? "ok  " : "FAIL"} ${name}`);

    for (const violation of violations) {
      console.log(`     ${violation.impact}: ${violation.id} — ${violation.help}`);
      for (const node of violation.nodes.slice(0, 4)) {
        console.log(`       ${node.target.join(" ")}`);
      }
      if (violation.nodes.length > 4) {
        console.log(`       … ${violation.nodes.length - 4} more`);
      }
    }
  }

  for (const route of ROUTES) {
    await send("Page.navigate", { url: route.url });
    await sleep(1600);
    await scan(route.name);
  }

  // A drifted check-in gives Gaps, Plan and Recap something real to render.
  await send("Page.navigate", { url: `${BASE}/?demo=1#/session` });
  await sleep(1400);
  await act(`document.querySelector('input[value="drifted"]').click()`);
  await sleep(300);
  await act(`(() => {
    const el = document.querySelector("#drift-note");
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")
      .set.call(el, "I got pulled into photosynthesis and respiration.");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
  await act(`[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Save check-in")).click()`);
  await sleep(1200);

  for (const route of ["gaps", "plan", "recap"]) {
    await send("Page.navigate", { url: `${BASE}/?demo=1#/${route}` });
    await sleep(1400);
    await scan(`${route} (with gaps)`);
  }

  // The review screen only exists after a parse, so drive the paste path.
  await send("Page.navigate", { url: `${BASE}/?demo=1#/add` });
  await sleep(1200);
  await act(`(() => {
    const el = document.querySelector("#syllabus-text");
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")
      .set.call(el, ["1. Cell structure", "2. Enzymes", "3. Respiration"].join("\\n"));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await sleep(200);
  await act(`[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Build my topic list")).click()`);
  await sleep(2000);
  await scan("review topics");
} finally {
  child.kill();
}

if (total > 0) {
  console.error(`\n${total} WCAG violation type(s) across scanned screens`);
  process.exit(1);
}
console.log("\nNo WCAG A/AA violations on the scanned screens");
