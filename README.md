# Anchor

Find your way back to the syllabus.

**Live:** <https://anchor-deep.vercel.app> · **Demo:** <https://anchor-deep.vercel.app/?demo=1> · **Source:** <https://github.com/Benjamin-911/anchor>

Anchor is a mobile-first study app for the thing most study apps ignore: **recovery**.
Most tools give you a timer and a to-do list. Anchor notices when you drifted off
your syllabus, works out what you skipped without noticing, and builds a short,
time-boxed plan to catch up.

Built for Hack4Service: AccessHack. Designed for a cheap Android phone on a slow
connection: no account, no server-side copy of your data, no fonts to download.

## Status

Working loop. Today, check-in, gaps, catch-up plan, syllabus, the "where was I?"
recap, syllabus import with a review step, and the optional Gemini parse route are
in place and wired to the tested core. The app installs to a home screen and keeps
working offline after one visit.

Syllabus import accepts pasted text (read on the device as a fallback) or a
photo (AI only, and it says so when that is unavailable). Nothing is saved until
you review and confirm the topic list.

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # core logic tests, no browser needed
npm run verify  # tests, typecheck and a production build
```

Open the app and choose **Try the sample course** (WASSCE Biology, 16 topics), or
go straight to `http://localhost:3000/?demo=1` for a demo-ready state.

## Deploy

Anchor is a static shell plus one optional server route, with no database. See
[DEPLOY.md](./DEPLOY.md) for the GitHub + Vercel walkthrough, the environment
variables, and the checks to run on the live link.

## Dev tools

- `node scripts/live.mjs https://your-site` checks the live deployment: the app
  route, security headers, manifest, worker cache headers, icons, social card and
  the AI route. `npm run live -- https://your-site` is the same thing.
- `node scripts/shots.mjs` drives headless Chrome through the real UI at a 390x844
  phone viewport and writes screenshots to `./screenshots` (ignored by git). Point
  it at the live site with `BASE_URL=https://your-site node scripts/shots.mjs`.
- `node scripts/probe.mjs <url>` prints layout measurements and any element
  overflowing the viewport.
- `node scripts/make-icons.mjs` redraws the PWA icons into `public/` and the app
  directory. The PNGs are committed, so this only matters if the mark changes.
- `node scripts/make-og.mjs` redraws the 1200x630 social preview card.
- `node scripts/a11y.mjs` runs axe-core over twelve screen states, including a
  populated Gaps, Plan, Recap and the review screen. Point it at the live site
  with `BASE_URL=https://your-site node scripts/a11y.mjs`.
- Offline check, against a real production build:

  ```bash
  npm run build
  npx next start -p 3100
  node scripts/offline.mjs   # loads once, cuts the network, reloads, checks screens
  ```

  Add `BASE_URL=https://your-site` to test the live deployment instead.

## How it works

The rules live in `src/lib/logic.ts` and are covered by `src/lib/logic.test.ts`:

- **Today** shows the first topic that is still waiting.
- **Check-in**: covered → covered · partly → shaky · drifted → stays queued and is
  protected from being called "missed"; topics named in the drift note become
  shaky.
- **Moving ahead** in the syllabus, including when a drift note names a later
  topic, marks the untouched topics before it as **missed**, so they are
  recoverable instead of silently lost.
- **Gaps** lists missed first, then shaky, in syllabus order.
- **Catch-up plan** gives every gap at least five minutes, weights missed topics
  double, and sums exactly to the time you have.
- **Recap** is built only from saved check-ins. It never invents progress.

Everything above works with no network and no AI.

## Accessibility

Status is never colour alone: every badge pairs an icon with a text label. Focus
rings are visible, tap targets are large, status changes announce themselves with
`aria-live`, and the progress bar carries an accessible name and value text.

axe-core scans of twelve screen states — including a populated Gaps, Plan and
Recap, and the review screen — report no WCAG A/AA violations. That is automated
coverage, not a substitute for testing with a screen reader on a real phone.

## Stack

Next.js (App Router, TypeScript, `src/`) · Tailwind CSS 3 · browser localStorage ·
service worker + web manifest · Gemini API route (optional, server-side key) ·
deployed on Vercel.

The AI route is `/api/ai`. Without `GEMINI_API_KEY` it answers 503 and the app
falls back to local behaviour; see `.env.example`.

## Privacy

Your syllabus, topics and check-ins are stored in your browser under
`anchor:course`. There is no account and no database. If you use an optional AI
helper, only the text you submit for that job is sent — and the app works with AI
switched off.

## Licence

MIT. See [LICENSE](./LICENSE).
