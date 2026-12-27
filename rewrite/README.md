# KartBlitz 3D

Use Node 24 in this directory. Run `npm ci`, then `npm run dev` locally. For validation, install Chromium via `npx playwright install chromium` on Linux or use Edge on Windows, then run `npm run check`. Only dist/ is public.

The branch workflow validates pushes and pull requests. Only a push to kartblitz-3d can publish. Create a separate Cloudflare Pages direct upload project kartblitz-3d with production branch kartblitz-3d. Set GitHub Actions secrets CLOUDFLARE_ACCOUNT_ID and KARTBLITZ_PREVIEW_TOKEN (Pages edit for the preview account). Do not reuse the Worker deployment token. Without preview access, CI retains a downloadable artifact and reports a warning. Roll back through the preview project's deployment history. Keep main, production bindings and legacy player records separate.

## Controls and play

W accelerates, S brakes, A and D steer. Hold X for boost and C for an available DRS zone. P requests tyre service near the finish. Esc pauses locally, R restarts, and F3 shows diagnostics. For split-screen the second driver uses the arrow keys and slash, period and comma for boost, zone and pit. On a touch device use landscape. Settings includes key remapping, volume, race conditions, tyres, adaptive resolution and an optional High motion blur effect.

Quick race and practice allow all circuits. Complete one and two races to unlock custom events at Solaris and Port Azure respectively. Custom races accept 4–22 vehicles. Earn credits for upgrades in noncompetitive races. Time trials and rooms do not use upgrade stats. Local records are separated by circuit, surface conditions, tyres and wing. Trial input submissions cover up to 20 minutes and require a running room service.

## Rooms and testing

Start the separate Node 24 service with `npm run rooms`. Clients on this machine use ws://127.0.0.1:8789. Choose the same track and room name, join from two windows and start from the host. A room runs one lap, up to twelve humans, with fifteen seconds to reconnect. The room service keeps verified trial results in preview-records.sqlite. Driver codes are pseudonyms rather than authenticated identities.

For remote testing use an isolated TLS reverse proxy and set the KARTBLITZ_PREVIEW_ROOM_URL Actions variable to the wss endpoint. Restrict origin, request rates and resource use at the proxy. The local test server alone is not a public hosting service. Do not connect to legacy rooms or databases.

`npm run train` regenerates the braking regression from simulated data. `npm run lint` checks formatting. `npm run check` runs TypeScript, Vite, Node tests and Playwright. `npm run desktop:build` packages an unsigned portable x64 preview on Windows. The Electron preview has its own storage profile.

Use /?grid=12 and /?grid=22 for repeatable camera stress scenes. The frame-time overlay excludes initial startup. These are rendering probes. For acceptance, run real races as described in PROGRESS.md.

Run `node benchmark.mjs 30 --race` after building to measure two 30-second AI races with five seconds of warm-up each. The 720p Low scenario runs 12 drivers on Sunset Speedway. The 1080p High scenario runs 22 drivers in the rain at Neon City. Add `--uncapped` to measure headless throughput without browser frame limiting. This measures animation callbacks during rendering, not frames presented on a physical monitor. Omitting `--race` selects the empty control and the two original render probes.
