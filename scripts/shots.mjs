/**
 * Dev-only mobile screenshot + flow harness.
 *
 *   node scripts/shots.mjs
 *
 * Drives headless Chrome through emulated phone viewports (390x844, DPR 2),
 * clicks the real UI, and writes full-page PNGs to ./screenshots.
 *
 * Why: it verifies the app end to end in a browser (not just that it compiles)
 * and produces the same screenshots the Devpost entry needs.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PORT = 9334;
const OUT = path.join(process.cwd(), "screenshots");
const PROFILE = path.join(process.env.TEMP ?? ".", "anchor-shots-profile");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ chrome --- */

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

/* ----------------------------------------------------------------- helpers --- */

const inPage = {
  clickText: (text) => `(() => {
    const el = [...document.querySelectorAll('a, button, label, [role="button"]')]
      .find((node) => node.textContent.replace(/\\s+/g, " ").includes(${JSON.stringify(text)}));
    if (!el) throw new Error("not found: ${text}");
    el.click();
    return true;
  })()`,
  typeInto: (selector, value) => `(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error("no field: ${selector}");
    const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return el.value;
  })()`,
};

/** The shell renders an aria-busy skeleton until saved state is ready. Screenshot
 *  only once it is gone, so a slow first load never produces a blank frame. */
async function waitForReady(send, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const { result } = await send("Runtime.evaluate", {
      expression: `!document.querySelector('[aria-busy="true"]') && document.body.innerText.trim().length > 0`,
      returnByValue: true,
    });
    if (result.value) return true;
    await sleep(150);
  }
  return false;
}

const SCENARIOS = [
  {
    name: "01-welcome",
    url: `${BASE}/`,
    settle: 1200,
  },
  {
    name: "02-today",
    url: `${BASE}/?demo=1#/today`,
    settle: 1500,
  },
  {
    name: "03-session",
    url: `${BASE}/?demo=1#/session`,
    settle: 1200,
  },
  {
    name: "04-session-drifted",
    url: `${BASE}/?demo=1#/session`,
    settle: 1200,
    steps: [
      { js: inPage.clickText("I drifted"), settle: 400 },
      {
        js: inPage.typeInto(
          "#drift-note",
          "I spent the hour on enzymes and respiration instead of cell division.",
        ),
        settle: 300,
      },
    ],
  },
  {
    // Full loop: cover two topics, drift once, then land on Today + Gaps.
    name: "05-after-checkin",
    url: `${BASE}/?demo=1#/session`,
    settle: 1400,
    steps: [
      { js: inPage.clickText("Covered it"), settle: 250 },
      { js: inPage.clickText("Save check-in"), settle: 900 },
      { js: `window.location.hash = "#/session"`, settle: 700 },
      { js: inPage.clickText("Covered it"), settle: 250 },
      { js: inPage.clickText("Save check-in"), settle: 900 },
      { js: `window.location.hash = "#/session"`, settle: 700 },
      { js: inPage.clickText("I drifted"), settle: 250 },
      {
        js: inPage.typeInto("#drift-note", "I got pulled into photosynthesis and respiration."),
        settle: 300,
      },
      { js: inPage.clickText("Save check-in"), settle: 1200 },
    ],
  },
  {
    name: "06-gaps-populated",
    url: `${BASE}/#/gaps`,
    settle: 1200,
  },
  {
    name: "07-recap",
    url: `${BASE}/#/recap`,
    settle: 1200,
  },
  {
    name: "08-syllabus",
    url: `${BASE}/#/syllabus`,
    settle: 1200,
  },
  {
    name: "09-plan",
    url: `${BASE}/#/plan`,
    settle: 1200,
  },
  {
    name: "10-add",
    url: `${BASE}/#/add`,
    settle: 1000,
  },
  {
    name: "11-review",
    url: `${BASE}/#/add`,
    settle: 1000,
    steps: [
      {
        js: inPage.typeInto(
          "#syllabus-text",
          [
            "1. Cell structure and organisation",
            "2. Cell cycle and cell division",
            "3. Enzymes",
            "4. Nutrition in plants: photosynthesis",
            "5. Transport in plants",
            "6. Respiration",
            "7. Genetics and heredity",
          ].join("\n"),
        ),
        settle: 200,
      },
      { js: inPage.clickText("Build my topic list"), settle: 1600 },
    ],
  },
  {
    name: "12-after-replace",
    url: `${BASE}/#/add`,
    settle: 1000,
    steps: [
      {
        js: inPage.typeInto(
          "#syllabus-text",
          ["1. Cell structure", "2. Enzymes", "3. Respiration"].join("\n"),
        ),
        settle: 200,
      },
      { js: inPage.clickText("Build my topic list"), settle: 1600 },
      { js: inPage.typeInto("#course-title", "WASSCE Biology (trimmed)"), settle: 200 },
      { js: inPage.clickText("Replace and save"), settle: 1200 },
    ],
  },
  {
    name: "14-photo-unavailable",
    url: `${BASE}/#/add`,
    settle: 1000,
    fullPage: true,
    steps: [
      {
        file: { selector: 'input[type="file"]', path: path.join(process.cwd(), "public/icon-512.png") },
        settle: 2500,
      },
      { js: "window.scrollTo(0, document.body.scrollHeight)", settle: 600 },
    ],
  },
];

/* -------------------------------------------------------------------- main --- */

try {
  await waitForChrome();
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("No page target");

  const { send } = await connect(page.webSocketDebuggerUrl);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });

  for (const scenario of SCENARIOS) {
    await send("Page.navigate", { url: scenario.url });
    if (!(await waitForReady(send))) {
      console.error(`  ! ${scenario.name}: still loading after navigate`);
    }
    await sleep(scenario.settle ?? 1200);

    for (const step of scenario.steps ?? []) {
      if (step.js) {
        const { exceptionDetails } = await send("Runtime.evaluate", {
          expression: step.js,
          awaitPromise: true,
          returnByValue: true,
        });
        if (exceptionDetails) {
          console.error(`  ! ${scenario.name}: ${exceptionDetails.text}`);
        }
      }
      if (step.file) {
        const { root } = await send("DOM.getDocument", {});
        const { nodeId } = await send("DOM.querySelector", {
          nodeId: root.nodeId,
          selector: step.file.selector,
        });
        if (!nodeId) {
          console.error(`  ! ${scenario.name}: no file field ${step.file.selector}`);
        } else {
          await send("DOM.setFileInputFiles", { nodeId, files: [step.file.path] });
        }
      }
      if (step.settle) await sleep(step.settle);
    }

    if (!(await waitForReady(send))) {
      console.error(`  ! ${scenario.name}: still loading before capture`);
    }

    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: scenario.fullPage === true,
    });
    fs.writeFileSync(path.join(OUT, `${scenario.name}.png`), Buffer.from(data, "base64"));
    console.log(`  shot ${scenario.name}.png`);
  }
} finally {
  child.kill();
}
