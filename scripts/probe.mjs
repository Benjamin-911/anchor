/**
 * Dev-only layout probe: opens Anchor in headless Chrome and prints real
 * measurements + any element overflowing the viewport.
 *
 *   node scripts/probe.mjs "http://localhost:3000/?demo=1"
 */
import { spawn } from "node:child_process";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9333;
const url = process.argv[2] ?? "http://localhost:3000/?demo=1";

const child = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${process.env.TEMP}\\anchor-probe`,
    "--window-size=390,900",
    url,
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForChrome() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch {
      // not up yet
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

try {
  await waitForChrome();
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  if (!page) throw new Error("No page target");

  const { send } = await connect(page.webSocketDebuggerUrl);
  await send("Runtime.enable");
  await sleep(2500);

  const expression = `(() => {
    const rect = (el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) }; };
    return JSON.stringify({
      innerWidth, innerHeight, dpr: devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      main: document.querySelector("main") ? rect(document.querySelector("main")) : null,
      body: rect(document.body),
      overflow: [...document.querySelectorAll("*")]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 10)
        .map((el) => ({ tag: el.tagName, cls: String(el.className).slice(0, 70), ...rect(el) })),
      todayCard: document.querySelector("section.card") ? rect(document.querySelector("section.card")) : null
    });
  })()`;

  const { result } = await send("Runtime.evaluate", { expression, returnByValue: true });
  console.log(JSON.stringify(JSON.parse(result.value), null, 2));
} finally {
  child.kill();
}
