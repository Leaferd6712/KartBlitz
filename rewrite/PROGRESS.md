# KartBlitz 3D delivery checklist

Work in rewrite/ on kartblitz-3d. Main baseline 8532a02. No production writes.

- [x] 0 · Isolate, document parity, verify reference, gate preview
- [x] 1 · Timed Sunset lap, input, restart, invalid lap rejection
- [x] 2 · Vehicle dynamics, elevation, replay and two clients
- [x] 3 · Surface and car materials, rain, rendering budgets
- [x] 4 · Racing AI, weather, upgrades and time trials
- [x] 5 · Online rooms, capacity and local competition
- [x] 6 · Eight circuits, garage, interface, sound and learning
- [ ] 7 · Browser and desktop verification, performance and release audit

## Reference flows to preserve

Quick Race with three rivals, configurable AI, timed practice and medals, personal ghost, Shootout, keyboard split-screen, private rooms and leaderboards. Cover setup, pit and tyre choices, speed zones and boost, coins, upgrades, paint, unlocks, settings, onboarding, news, touch and keyboard, offline desktop. Check equalized competitive handling independently from cosmetics.

## Evidence

- 0 · Archived baseline built 90 assets, six simulation scenarios, unit suite and 4 Edge race/time trial/split-screen tests passed. New shell passed build and browser smoke. Branch CI configured. External blocker: no local Cloudflare login. Public deployment requires independent Pages access.

- 1 · Sunset spline, WebGL chase view, timed lap, track limits, touch and keyboard. Simulation gate tests and both Edge scenarios passed.

- 2 · Replay matched across three display rates. 60 vs 120 Hz straight test passed. Two WebSocket clients agreed on server state, forged throttle rejected. Room transport is a local Node trial pending hosting.

- 3 · Three.js retained. Low Sunset with 12 and wet Neon with 22 rendered in Edge. Screenshots reviewed. Headless warmup results are not hardware qualification. Laptop and high-refresh measurements remain open.

- 4 · Wet racing and track drying, AI pacing and passing, tyre service, power upgrades, local PB samples and multiplayer-independent trial rules. Seven Node tests and four Edge tests passed.

- 5 · Local Node rooms verified with 6, 12 and experimental 22 socket connections, admission limits and seat recovery. Client prediction and split views implemented. Remote latency, human sessions and hosting unverified.

- 6 · Eight layouts, procedural environments, weather shaders, garage, personal records and synthesized sound. Braking model evaluated on 39 held-out cases. 18 Node tests and 6 Edge scenarios passed. Final art, long-run profiling and parity gaps remain in review.
- 7 · Local development candidate passed formatting, type checking, Vite, 22 Node checks and 9 Edge scenarios. These include a two-browser race, touch, split-screen, replay verification, 12 cars for 20 simulated minutes, wet 22-car AI racing, garage and grid rendering. The final unsigned Windows x64 portable package passed its hidden menu and WebGL smoke test. Port Azure now includes a verified two-level crossing. Hurricane Pass includes an enclosed section with audio feedback.

## Release gates still open

The checked stages above refer to delivered development builds. Production readiness remains open.

- [ ] Publish and roll back on the separate public preview site. GitHub Actions confirmed missing preview access. No project credentials or production bindings were changed.
- [ ] Provision a separate online service, qualify real connections with latency and loss, and test persistent recovery and abuse limits. The current server is a Node loopback trial with one-lap rooms. It does not offer hosted matchmaking.
- [ ] On the reference laptop, measure 12-car races at 720p Low for 20 real minutes, plugged in and on battery, then repeat on a named 120 Hz machine with 22 at 1080p High. Record average, p95, p99, 1% lows, memory and stalls. Repeat cold and warm. Check split-screen separately. Browser screenshots and accelerated simulated time cannot certify these targets.
- [ ] Finish track-specific art and handling validation. The environments and vehicles are procedural. The wet road uses screen-space reflections, the High showroom uses a planar reflector, and lighting uses a generated environment rather than a captured HDR panorama. The current audio blends generated samples and synthesis. Final recorded assets, on-device mix review, bespoke buildings, terrain, full livery tools and final mix remain open.
- [ ] Review progression and original feature parity with actual drivers. Local saves are separate. The current tier includes three upgrade categories and personal ghosts. Replay verification uses pseudonyms and has no legacy account migration. Competitive AI uses a trained braking predictor with conventional driving logic. Validate AI traffic and training on unseen weather seeds before promoting a release.
