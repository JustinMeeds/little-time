# Little Time

A calm visual timer for very young children. Time is something you can see getting smaller.

A parent sets up a timer ("five more minutes to play"), hands the phone over, and the child taps the big shape to begin. Over the next five minutes the shape empties — a clock face that disappears clockwise, a vessel that drains, or a moon that wanes — until nothing is left and a single soft chime plays. No numbers to read, no rewards, no urgency.

- **Parents configure. Children observe and participate.** Setup is an adult form; Running is a single large object with nothing to poke.
- **Timestamps, not ticks.** The wall clock is the source of truth, so reloads, backgrounding and throttled tabs all recover to the right remaining time.
- **Local only.** No accounts, no server, no analytics. Settings and the active timer live in `localStorage`.
- **Installable PWA.** Works offline once loaded.

## Native iOS app

A SwiftUI version lives in [`ios/`](ios/README.md), mainly so the chime can play when the phone is locked. Scope and status: [docs/ios-scope.md](docs/ios-scope.md). The PWA below is unchanged.

## Development

```bash
npm install
npm run dev
```

Opens on <http://localhost:5173>.

| Command            | What it does                                              |
| ------------------ | --------------------------------------------------------- |
| `npm run dev`      | Vite dev server                                           |
| `npm test`         | Vitest, single run (timer engine, persistence, UI flows)  |
| `npm run test:watch` | Vitest in watch mode                                    |
| `npm run lint`     | oxlint                                                    |
| `npm run build`    | Type-check + production build into `dist/`                |
| `npm run preview`  | Serve `dist/` locally (needed to exercise the service worker) |
| `npm run icons`    | Regenerate `public/icons/*.png` from `scripts/icon.svg`   |

## How it works

```
src/
  App.tsx                      state → screen routing, chime, wake lock
  timer/engine.ts              pure state machine: ready → running ⇄ paused → complete
  timer/useTimer.ts            owns state, persists it, reconciles on visibility/focus
  timer/useProgress.ts         requestAnimationFrame sampler for the running visual
  timer/persistence.ts         defensive localStorage load/save
  hooks/                       useSettings, useWakeLock, useLongPress
  audio/chime.ts               Web Audio bell chime, C5 + G5 (no asset files)
  components/                  Setup / Ready / Timer / Complete screens, sheets
  components/visualizers/      Clock, Drain, Moon (SVG, driven by progress 1 → 0)
```

The timer stores `startedAt`, `endsAt` and `durationMs`. Remaining time is always `max(0, endsAt − now)`; pausing freezes `remainingMs` and resuming derives a fresh `endsAt`, so no drift accumulates. When the page becomes visible again the state is reconciled against the clock — if the timer expired while the app was suspended it lands directly on **All done** and plays the chime once (a persisted flag prevents replays on reload).

Adult-only gestures are press-and-hold: hold the **Little Time** wordmark for a second to open Parent Settings; hold **Back** on the Ready screen to return to Setup; hold the small bar under a running timer to reveal Pause / Restart / End. Restart and End additionally require holding the button. Ordinary taps on the running timer do nothing.

When a timer ends, **Again** re-arms the same duration, visualizer and next activity and waits on Ready for the child's tap; **New timer** returns to Setup. Parent Settings includes **Preview chime** so the completion sound can be heard without running a timer.

## Production build

```bash
npm run build
```

Outputs a static site to `dist/` with a web app manifest, precaching service worker (`vite-plugin-pwa` / Workbox) and icons. No environment variables, no external services.

## Where it's deployed

Two deploys run side by side, both built from `main`. Checked 2026-12-10.

| Target | What's live | How it updates | Evidence |
| --- | --- | --- | --- |
| **Vercel** | <https://little-time.vercel.app> (the repo's homepage). Last production deploy: `f5b90ff` on 2026-09-26, which is the current `main`. | Vercel's GitHub integration: every push to `main` is a production deploy; other branches get preview deploys. | GitHub deployments API shows Production deployments for every `main` commit. |
| **Homelab** (Docker, `infra/docker/` + `docker-compose.yml`) | Runs on host `homelab` as its own Compose project on `127.0.0.1:8081`, reached privately over Tailscale Serve. Our Home links to it as an app tile. Which commit the container was built from is **unknown** from here. | Manual: `docker compose up -d --build` on the host. `homelab/ops/deploy.sh` lists `little-time` as a placeholder it refuses until its path and health check are confirmed, so there is no scripted deploy yet. | `homelab` repo `docs/platform.md` ("Little Time": independent Compose project, loopback 8081, private Tailscale route); `our-home` registry entry `little-time`. |

Treat a merge to `main` as a production release on Vercel. The homelab copy only changes when someone rebuilds it on the host.

## Deploy to Vercel

The project is a plain Vite app and Vercel detects it automatically.

1. Push the repository to GitHub / GitLab / Bitbucket.
2. In Vercel, **Add New → Project**, import the repository.
3. Accept the detected settings: framework **Vite**, build command `npm run build`, output directory `dist`.
4. Deploy.

Or from the terminal:

```bash
npx vercel --prod
```

`vercel.json` only adds `Cache-Control: no-cache` for `sw.js`, so updated service workers are picked up promptly, and serves `manifest.webmanifest` as `application/manifest+json`.

## Homelab deployment

A standalone Docker image (Node 22 build → `nginx:1.27-alpine` serving `dist/`) lives in `infra/docker/`, with `docker-compose.yml` at the repo root. From the repo root:

```bash
docker compose up -d --build
```

Check it:

```bash
docker compose ps
```

```bash
curl http://127.0.0.1:8081/health
```

`/health` returns `ok` straight from nginx, independent of the app and service worker.

- The host port is deliberately **loopback-only** (`127.0.0.1:8081` → container `8080`); nothing is exposed on the LAN.
- Private remote HTTPS is expected to come from **Tailscale Serve** on the host, proxying to `http://127.0.0.1:8081`. That configuration is not part of this repository.
- The container runs nginx as a non-root user with a read-only root filesystem, a `/tmp` tmpfs, all capabilities dropped and `no-new-privileges`.
- nginx reproduces the `vercel.json` headers (`sw.js` no-cache, `manifest.webmanifest` as `application/manifest+json`) and falls back to `index.html` for unknown paths.

Vercel remains supported and unchanged; the Docker files are not used by it.

## Install on an iPhone Home Screen

1. Open the deployed URL in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**.
3. Tap **Add**. Little Time opens full-screen, without browser chrome, and keeps working without a connection.

Tap the timer once inside the installed app before relying on the chime — iOS only allows audio after a user gesture, which the child's starting tap provides.

## Limitations

- **Background execution.** A web app cannot run a guaranteed background alarm. If the phone locks or the app is switched away, the timer keeps correct time (it is clock-based) and shows the right state the moment it is reopened, but the chime can only play while the app is in the foreground. Keep Little Time on screen while a timer runs — which is the point of it. Screen Wake Lock is requested while running (where the browser supports it) so the display stays on.
- **Wake Lock** is unavailable in some browsers and denied on low battery; the timer is unaffected.
- The completion chime is synthesised with Web Audio; if the browser blocks audio (silent switch on iOS, no prior gesture) the timer still completes visually.
