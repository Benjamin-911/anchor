# Deploy Anchor

Anchor is one Next.js app with no database and no accounts. The only server code
is `/api/ai`, and it is optional. A free Vercel Hobby project plus a GitHub repo
is enough.

## Before you deploy

```bash
npm run verify   # tests, typecheck, production build
git status       # must be clean; .env.local and screenshots/ are ignored
```

Check that no key is committed:

```bash
git log --all -p -- .env.local
```

## 1. Put it on GitHub

Create an **empty** repository at <https://github.com/new> (no README, no
.gitignore — this project already has both). Then, from `anchor/`:

```bash
git remote add origin https://github.com/<your-user>/anchor.git
git branch -M main
git push -u origin main
```

Public or private both deploy on Vercel. Public is easier for judges to inspect;
the hackathon asks for a source repo, so public is the safer choice.

## 2. Import it into Vercel

1. Go to <https://vercel.com/new> and sign in with GitHub.
2. Import the `anchor` repository.
3. Leave the defaults: framework **Next.js**, root directory `.` (the repo root
   is the app), build `npm run build`, install `npm install`.
4. Under **Environment Variables**, add these for Production (and Preview):

   | Name | Value | Needed? |
   | --- | --- | --- |
   | `GEMINI_API_KEY` | key from <https://aistudio.google.com/apikey> | Optional |
   | `GEMINI_MODEL` | e.g. `gemini-flash-lite-latest` | Optional |
   | `NEXT_PUBLIC_SITE_URL` | `https://<project>.vercel.app` | Recommended |

   `NEXT_PUBLIC_SITE_URL` is only used to build absolute links for the social
   preview image. Set it after the first deploy, then redeploy once.

5. Press **Deploy**. The first build takes a minute or two.

`vercel.json` pins the framework to Next.js, so a wrong preset in the dashboard
cannot quietly turn the app into a static folder.

Without `GEMINI_API_KEY`, the app still works: pasted text is parsed on the
device and the photo button explains that AI reading is off. Do not add the key
on the client and never prefix it with `NEXT_PUBLIC_`.

## 3. Check the live site

`npm run live -- https://<project>.vercel.app` covers the mechanical checks below
in one command. Then walk the first few by hand:

Open the production URL on a phone, ideally a cheap Android on mobile data:

- [ ] `/?demo=1` loads the WASSCE Biology sample and Today shows a topic.
- [ ] Start studying → check in as "covered" → Today advances.
- [ ] Start a session, choose "I drifted", type a note → Gaps shows missed/shaky.
- [ ] Build a catch-up plan → slices sum to the chosen minutes.
- [ ] Add syllabus → paste text → review → save replaces the course.
- [ ] Photo import: parses with a key; without one it says reading is off.
- [ ] Add to home screen / install, then turn on airplane mode and reload: the
      app opens, the offline banner appears, and the loop still works.
- [ ] View source or `curl -I` the URL: no `X-Powered-By`, and `/sw.js` is
      `max-age=0`.

## Updating

```bash
git push        # Vercel builds and promotes the production deployment
```

Bump `VERSION` in `public/sw.js` whenever the shell changes, so existing installs
drop the old cache. Data lives in `localStorage` under `anchor:course` and is not
touched by a deploy.

## Notes and limits

- The AI route limits each warm server instance to 30 requests an hour. That is
  a guard against one tab draining a free key, not a security boundary.
- A Gemini key is server-side only. If it leaks, revoke it in AI Studio and
  replace the Vercel variable.
- No CSP header yet: Next injects inline bootstrap scripts, and a correct policy
  needs nonces. The headers that are set cover framing, sniffing and referrers.
- HEIC photos from some iPhones may not decode in the browser. The app says the
  photo could not be read and points at pasting the text.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Every app route 404s but `/sw.js` and the icons load | Framework preset is not Next.js, or Root/Output Directory points at `public`. Set Framework to **Next.js**, clear Root and Output Directory, then redeploy. `vercel.json` pins the framework; the dashboard can still override the directories. |
| `/api/ai` returns 503 | Key not set for this environment, or set after the last deploy |
| `/api/ai` returns 429 | Per-instance rate limit; wait, or raise `RATE_LIMIT` |
| Build fails on Node version | Project needs Node 20.9+; set Node 22.x in Vercel settings |
| Social preview shows localhost | Set `NEXT_PUBLIC_SITE_URL` and redeploy |
| Old version keeps loading | Bump `VERSION` in `public/sw.js` and redeploy |
