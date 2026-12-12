# Devpost copy deck — Anchor

This is a copy deck, not the submission itself. Paste each block into the
matching field. Do not paste this whole file into the About box.

- Project name: **Anchor**
- Live app: <https://anchor-deep.vercel.app>
- Demo: <https://anchor-deep.vercel.app/?demo=1>
- Source: <https://github.com/Benjamin-911/anchor>
- Thumbnail: `screenshots/00-thumbnail-3x2.png` (1500×1000)
- Gallery: `screenshots/01-welcome.png`, `06-gaps-populated.png`,
  `09-plan.png`, `11-review.png`, `13-offline.png`

## Elevator pitch

A recovery-first study app. It notices when you drift off your syllabus, works
out what you actually covered, and builds a short catch-up plan from the time
you really have.

## About the project

Paste from `## Inspiration` down to the end of the SDG list — stop before
`## Built with`, which is a separate field.

## Inspiration

The barrier is not motivation. It is losing the thread.

A learner sits down after a long day, opens the syllabus, and starts on cell
structure. Forty minutes later they have drifted into photosynthesis because it
was more interesting, or because the page was already open. The app they were
using marks the session complete and moves to the next topic. Nothing records
that two topics in between were skipped. Weeks later the gap shows up in a mock
exam with no explanation.

Most study apps optimise the forward path: timers, streaks, flashcards, a longer
to-do list. Almost none optimise the way back. That is the barrier Anchor
targets: a learner with limited time, data and quiet study space needs recovery
to be cheap, not another source of guilt.

## What it does

Anchor keeps one course in the browser and asks one question after each session:
how did it go?

- **Today** shows exactly one topic, not the whole syllabus.
- **Check-in** offers Covered it, Partly, or I drifted. Drifting is not treated
  as failure; it is the input the app needs.
- **Drift notes** let the learner say what they actually studied. Anchor matches
  that sentence against syllabus topics on the device and marks the ones they
  touched as shaky, so the work is not lost.
- **Moving ahead** in the syllabus, including when a drift note names a later
  topic, marks the untouched topics before it as missed, so they are
  recoverable instead of silently lost.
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
script proves it: it loads the production build, cuts the network in Chrome,
reloads, and checks that Today, saved progress and Gaps still work.

## Challenges we ran into

- **Making "drifted" safe to admit.** The first designs looked like a scoreboard.
  The check-in had to be neutral, and the copy had to promise that a drifted
  topic stays queued rather than becoming a failure.
- **Exact time budgets.** A plan that says "about 30 minutes" is not useful. The
  slice algorithm uses largest-remainder rounding so the total is exact, while
  still weighting missed topics.
- **Being honest about AI.** A photo that fails because no key is configured is
  not the same as a photo that could not be read. The UI distinguishes them.
- **Offline without a duplicate app.** Hash routing keeps one document, which
  makes the cached shell simple and avoids stale route-level HTML.

## Accomplishments that we're proud of

- A complete study loop that works with the radio off, verified against the live
  production build rather than assumed.
- 29 logic tests, a clean typecheck and a clean production build, all in one
  `npm run verify`.
- No automated WCAG A/AA violations across twelve screen states, including
  populated Gaps, Plan, Recap and the review screen. Status is never colour
  alone: every badge pairs an icon with a text label.
- Zero webfonts, zero icon packages, zero database, no account.
- The live build was checked with axe-core (twelve screen states) and an offline
  reload; keyboard-only navigation and focus states were checked on the same
  build locally.

## What we learned

Recovery needs different language from productivity. "You missed three topics"
closes a door; "these three are waiting, and here is a 15 minute way back" opens
one. Small copy decisions mattered as much as the plan algorithm.

## What's next

- Let a learner edit a check-in after the fact.
- An optional reminder that never leaves the device.
- More testing with a screen reader and on low-end Android hardware.
- Import a real school syllabus on a phone, not only the sample course.

## Accessibility and privacy

Status is never colour alone, focus rings are visible, tap targets are large,
status changes announce themselves with `aria-live`, and the progress bar has an
accessible name and value text. There is no account and no database. The course
and check-ins stay in the browser under `anchor:course`; only the text or photo
you explicitly submit to the optional AI helper leaves the device.

## Built for SDG 4, 10, 3 and 11

- **SDG 4, quality education.** Supports continuity for learners whose study time
  is fragmented, and makes coverage gaps visible before an exam does.
- **SDG 10, reduced inequalities.** No account, no paid tier, no data-heavy
  assets; works on a cheap phone and an intermittent connection.
- **SDG 3, good health and well-being.** Reframes a drifted session as recoverable
  rather than a personal failure, reducing the guilt loop around study.
- **SDG 11, sustainable cities and communities.** Local-first storage and a
  cached shell mean less data transferred and a usable tool during outages.

## Built with

Next.js, React, TypeScript, Tailwind CSS, localStorage, Service Worker, Web App
Manifest, Gemini API, Vercel

## Gallery captions

| File | Caption |
| --- | --- |
| `01-welcome.png` | Start with a sample syllabus or paste your own. No account, no sign-up. |
| `06-gaps-populated.png` | Missed first, then shaky, in syllabus order. |
| `09-plan.png` | 15 minutes, split exactly, with the gaps that did not fit named. |
| `11-review.png` | Every imported topic is visible and editable before anything is saved. |
| `13-offline.png` | Airplane mode after one visit: Today, saved progress and Gaps still work. |

## If the form asks for a short summary

Anchor is a mobile-first study app for the part most study tools ignore:
recovery. It notices when a learner drifts off their syllabus, works out which
topics they actually touched, and builds a short catch-up plan from the time
they really have. No account, no server copy of their notes, and it keeps
working with the connection off. Built solo in Freetown for Hack4Service:
AccessHack.

## Video

Optional. The entry is complete without it, so nothing needs to wait on a
recording. If you do make one later, upload it to YouTube as **Unlisted** and
paste that link; keep it between 1 and 3 minutes. The shot list is in
`SUBMISSION.md` under "Demo video script".
