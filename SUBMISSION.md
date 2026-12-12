# Anchor — Devpost submission copy

Working copy of the entry. Both links are live.

- Live app: `https://anchor-deep.vercel.app`
- Demo: `https://anchor-deep.vercel.app/?demo=1`
- Source: `https://github.com/Benjamin-911/anchor`

## Tagline

Find your way back to the syllabus.

## Short description

Anchor is a mobile-first study app for the part most study tools ignore: recovery.
It notices when you drift off your syllabus, works out which topics you actually
touched, and builds a short catch-up plan from the time you really have. No
account, no server copy of your notes, and it keeps working with the connection
off.

## Inspiration

The barrier is not motivation. It is losing the thread.

A learner sits down after a long day, opens the syllabus, and starts on cell
structure. Forty minutes later they have drifted into photosynthesis because it
was more interesting, or because the page was open. The app they were using marks
the session complete and moves to the next topic. Nothing records that two topics
in between were skipped. Weeks later the gap shows up in a mock exam with no
explanation.

Most study apps optimise the forward path: timers, streaks, flashcards, a longer
to-do list. Almost none optimise the way back. That is the specific accessibility
barrier Anchor targets: a learner with limited time, data and quiet study space
needs recovery to be cheap, not another source of guilt.

## What it does

Anchor keeps one course in the browser and asks one question after each session:
how did it go?

- **Today** shows exactly one topic, not the whole syllabus.
- **Check-in** offers Covered it, Partly, or I drifted. Drifting is not treated as
  failure; it is the input the app needs.
- **Drift notes** let the learner say what they actually studied. Anchor matches
  that sentence against syllabus topics on the device and marks the ones they
  touched as shaky, so the work is not lost.
- **Skipping ahead** is handled honestly: when a drift note shows work further
  down the syllabus, the untouched topics before it become missed instead of
  silently disappearing.
- **Gaps** lists missed topics first, then shaky ones, always in syllabus order.
- **Catch-up plan** turns those gaps into a 15, 30 or 60 minute plan. Every gap
  kept gets at least five minutes, missed topics get the longer slices, and the
  slices sum exactly to the time chosen. Gaps that do not fit are named, not
  squeezed.
- **Recap** answers "where was I?" in two or three lines built only from saved
  check-ins. It never invents progress.
- **Syllabus import** accepts pasted text or a photo, then requires review before
  anything is saved. Pasted text is parsed on the device as a fallback.

There is a sample WASSCE Biology course behind **Try the sample course**, and
`?demo=1` opens it directly.

## How we built it

The core is a small set of pure functions in `src/lib/logic.ts`, covered by 29
tests that run without a browser: the missed sweep, drift matching, the gap
queue, the time-boxed plan, the recap, and the local syllabus parser.

The interface is a single Next.js document with hash routes, so the whole loop
works from one cached shell. There are no webfonts and no icon library: system
fonts and inline SVG keep the download small on a metered connection. Photos are
downscaled on the phone before they are sent anywhere.

AI is optional. One server route calls Gemini to read a photo or messy text; the
key never reaches the browser. Without a key, the app returns the same honest
message and offers paste instead. Everything else, including drift matching and
the recap, is deterministic and local.

A service worker caches the shell and app code after the first visit. An offline
script proves it: it loads a production build, cuts the network in Chrome,
reloads, and checks that Today, saved progress and Gaps still work.

## Challenges

- **Making "drifted" safe to admit.** The first designs looked like a scoreboard.
  The check-in had to be neutral, and the copy had to promise that a drifted
  topic stays queued rather than becoming a failure.
- **Exact time budgets.** A plan that says "about 30 minutes" is not useful. The
  slice algorithm uses largest-remainder rounding so the total is exact, while
  still weighting missed topics.
- **Being honest about AI.** A photo that fails because no key is configured is
  not the same as a photo that could not be read. The UI now distinguishes them.
- **Offline without a duplicate app.** Hash routing keeps one document, which
  makes the cached shell simple and avoids stale route-level HTML.

## Accomplishments

- A complete study loop that works with the radio off, verified against a real
  production build rather than assumed.
- 29 logic tests, a clean typecheck and a clean production build, all in one
  `npm run verify`.
- No automated WCAG A/AA violations across twelve screen states, including
  populated Gaps, Plan, Recap and the review screen. Status is never colour alone.
- Zero webfonts, zero icon packages, zero database, no account.

## What we learned

Recovery needs different language from productivity. "You missed three topics"
closes a door; "these three are waiting, and here is a 15 minute way back" opens
one. Small copy decisions mattered as much as the plan algorithm.

## What's next

- Record a real syllabus being imported on a phone, not just the sample.
- Let a learner edit a check-in after the fact.
- Optional reminder that never leaves the device.
- More thorough testing with a screen reader and on low-end Android hardware.

## Built with

Next.js 16 (App Router, TypeScript) · React 19 · Tailwind CSS 3 · browser
localStorage · service worker and web manifest · Gemini API (optional,
server-side) · Vercel.

## SDG alignment

- **SDG 4, quality education.** Supports continuity for learners whose study time
  is fragmented, and makes coverage gaps visible before an exam does.
- **SDG 10, reduced inequalities.** No account, no paid tier, no data-heavy
  assets; works on a cheap phone and an intermittent connection.
- **SDG 3, good health and well-being.** Reframes a drifted session as recoverable
  rather than a personal failure, reducing the guilt loop around study.
- **SDG 11, sustainable cities and communities.** Local-first storage and a
  cached shell mean less data transferred and a usable tool during outages.

## Screenshots and captions

Captured from the live deployment at 390x844, not from a local server.

1. `01-welcome.png` — Start with a sample syllabus or paste your own. No account.
2. `02-today.png` — One topic at a time, with coverage and a plain way back.
3. `06-gaps-populated.png` — Missed first, then shaky, in syllabus order.
4. `09-plan.png` — 15 minutes, split exactly, with dropped gaps named.
5. `11-review.png` — Every imported topic is visible and editable before saving.
6. `13-offline.png` — Airplane mode after one visit: the loop still works.

## Demo video script (about 90 seconds)

| Time | Shot | Voice-over |
| --- | --- | --- |
| 0:00 | Today screen, thumb scrolling the syllabus away | "You sit down to study. Forty minutes later you have drifted, and the syllabus has quietly moved on." |
| 0:10 | Tap Start studying, then check-in | "Anchor asks one question after each session. Covered, partly, or drifted." |
| 0:22 | Choose I drifted, type the note | "Say what you actually did. Anchor finds those topics in your syllabus." |
| 0:32 | Gaps screen | "The topics before it are marked missed, not lost. Missed comes first, then shaky." |
| 0:42 | Build a catch-up plan, pick 15 min | "Tell it the time you really have. It splits that time exactly, and names what does not fit." |
| 0:56 | Add syllabus, paste list, review | "Import a syllabus by pasting text or taking a photo. Nothing saves until you check it." |
| 1:12 | Recap screen | "Where was I? Two lines, built only from what you logged." |
| 1:20 | Turn on airplane mode, reload | "After one visit it works offline. No account, and your data stays on the device." |
| 1:28 | Title card | "Anchor. Find your way back to the syllabus." |

## Before publishing

- [x] Replace the live URL and repo URL above.
- [x] Confirm the live link opens with `?demo=1` on a phone.
- [x] Live check, axe-core audit and offline reload pass against production.
- [ ] Record the real-syllabus import on a phone; do not claim it until it is recorded.
- [ ] Choose five screenshots from the current build and check the captions match.
- [ ] (Optional) Record a demo video under three minutes; the entry is complete without one.
