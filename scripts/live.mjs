/**
 * Live deployment check.
 *
 *   node scripts/live.mjs https://your-app.vercel.app
 *
 * A 200 on the homepage is not enough: a project with the wrong framework preset
 * happily serves public/ and 404s every app route. These checks prove the real
 * Next.js build is answering, the PWA pieces are deployed, and the AI route
 * rejects bad input with JSON instead of a Vercel 404 page.
 */
const BASE = (process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

let failures = 0;
function check(label, ok, detail = "") {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function request(path, init) {
  const response = await fetch(BASE + path, { redirect: "manual", ...init });
  return response;
}

console.log(`\nLive check — ${BASE}\n`);

const home = await request("/");
const html = await home.text();
check("/ returns 200", home.status === 200, `got ${home.status}`);
check("the app answers, not just public/", html.includes("Anchor"));
check("security header from next.config", home.headers.get("x-content-type-options") === "nosniff");
check("manifest linked", html.includes("manifest.webmanifest"));
check("social card present", /og:image/.test(html));

const manifest = await request("/manifest.webmanifest");
const manifestText = await manifest.text();
let manifestJson = null;
try {
  manifestJson = JSON.parse(manifestText);
} catch {
  manifestJson = null;
}
check("/manifest.webmanifest returns JSON", manifest.status === 200 && manifestJson !== null);
check(
  "manifest describes an installable app",
  Boolean(manifestJson?.name && manifestJson?.start_url && manifestJson?.icons?.length && manifestJson?.display === "standalone"),
);

const worker = await request("/sw.js");
const workerText = await worker.text();
check("/sw.js returns the worker", worker.status === 200 && workerText.includes("anchor"));
check(
  "worker is never cached by the CDN",
  (worker.headers.get("cache-control") ?? "").includes("max-age=0"),
);

const og = await request("/og.png");
check("/og.png returns a PNG", og.status === 200 && og.headers.get("content-type") === "image/png");

const robots = await request("/robots.txt");
const robotsText = await robots.text();
check(
  "/robots.txt is served by the app",
  robots.status === 200 && /user-agent/i.test(robotsText),
);

for (const icon of ["/icon-192.png", "/icon-512.png"]) {
  const response = await request(icon);
  check(`${icon} returns a PNG`, response.status === 200 && response.headers.get("content-type") === "image/png");
}

const api = await request("/api/ai", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
const apiType = api.headers.get("content-type") ?? "";
check("/api/ai is deployed", api.status === 400 && apiType.includes("application/json"), `${api.status} ${apiType}`);

const missing = await request("/this-route-does-not-exist");
check("unknown routes are 404s", missing.status === 404);

if (failures > 0) {
  console.error(`\n${failures} live check(s) failed`);
  process.exit(1);
}
console.log("\nAll live checks passed");
