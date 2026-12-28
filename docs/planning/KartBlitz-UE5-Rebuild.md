# KartBlitz | Unreal Engine 5 rebuild

**Technical direction and delivery plan** · Windows x64 · Source baseline `d42b0f9` · Planning document, no native build has been produced

## 1. Scope and assumptions

**Confirmed direction.** Build a native, third-person Formula arcade racer with stylized realism. Keep the two-panel paddock, live garage, corner HUD, locked camera, stable steering, dynamic weather, tyre service and eight circuits. Support 4–22 cars, two local views and initially 12 human racers, with room for 22 later. Retain Quick Race, Custom Race, Shootout, Time Trial and Online. Competitive performance stays independent of purchases.

**Working assumptions to confirm before production**

| Assumption | Default and how to change it |
|---|---|
| Distribution | Personal or otherwise authorized Windows PCs. Portable means a relocatable game folder with one launch EXE. Strict single-file or zero-prerequisite delivery needs a separate feasibility decision at M0. |
| Engine and tools | Start with a supported, non-preview UE5 release. Pin the exact patch, compiler, SDK and plugins after a clean package test. Use Blender 5.2 for source art. Cinema 4D is an optional DCC using the same export contract. |
| Product boundary | The existing browser version remains independently playable. Native development uses a separate project and branch. No cross-play, browser login dependency or automatic save transfer is assumed. |
| Content | One original open-wheel chassis with multiple liveries and visual parts. An optional wet-weather light kit supplies headlamps. Additional classes plug into vehicle definitions. Jungle, water, fire and crystal lighting are a Verdant Valley showcase layer, independently switchable from racing. |
| Controls and camera | Keyboard and XInput gamepad first. Retain touch on suitable PCs via mapped actions. Steering wheels and force feedback require device-specific qualification. Offline play needs no online service. |
| Production | One gameplay engineer and one technical artist working in parallel, with part-time multiplayer, sound and QA support. Milestone times are planning estimates. Hardware tiers are test proposals, not measured minimums. |

**Recommendation.** Prove the driving on Sunset Speedway and the rendering cost on one rain-soaked Neon City straight before committing to full circuit art. A renderer swap alone would preserve the current constraints on movement. The native version should allow the driver to pick a line, lose grip, recover and cross a bridge without snapping back to the track spline.

## 2. What the repository actually supplies

The [root game](../../README.md) uses Canvas for racing. The [3D preview](../../rewrite/PROGRESS.md) is the relevant design reference. It uses TypeScript, Three.js, Web Audio, Electron and a separate Node room service. No Unreal project is tracked in the reviewed tree. The existing Windows package proves the web wrapper starts. It provides no evidence of native UE performance.

| Evidence in the preview | Preserve | Deliberate change |
|---|---|---|
| [Simulation](../../rewrite/src/sim.ts) and [track sampling](../../rewrite/src/track.ts) | 60 Hz reference input traces, grip, wear, heat, downforce, boost, DRS, braking and banking | Replace distance and lateral offset as the physical position with a world-space rigid body. Use progress only for rules, guidance and timing. |
| [Race](../../rewrite/src/race.ts), [pace](../../rewrite/src/pace.ts) and [pits](../../rewrite/src/pits.ts) | Mode rules, AI difficulty ordering, paired garages, four distinct tyre actions and minimum three-second service | Train new braking distances and racing lines from native telemetry. Author a separate, speed-limited pit route with entry and exit gates. Replace fixed offsets with validated stall transforms. |
| [Mount](../../rewrite/src/mount.ts) and [model](../../rewrite/src/model.ts) | Chassis-relative framing, front hubs limited to about 16°, fixed rear steering | Separate collision, visual suspension and camera transforms. Keep hub centres stable. Enable wheel spin only on a concentric tyre child once wobble tests pass. |
| [Menu and saves](../../rewrite/src/main.ts), [trial](../../rewrite/src/trial.ts), [rooms](../../rewrite/server/room.ts) | Menu order, paint channels, records, ghosts, two-player input and server authority | Replace DOM, localStorage and browser prediction. Version native records by physics, rules and layout. Archive legacy records separately because lap times will change. |

**Track conversion order.** I measured the following centerline lengths by running the existing circuit sampler. These are horizontal reference lengths, rounded to metres. Native road-surface distance will differ with elevation. Keep [layout IDs](../../rewrite/src/layouts.ts) stable even when the build order changes.

| ID | Circuit | Origin | Reference | Primary acceptance scene |
|---|---|---|---:|---|
| 0 | Sunset Speedway | Remaster | 1,436 m | First lap, kerbs, low sun, grid and pit entry |
| 3 | Neon City GP | Remaster | 3,644 m | Rain, neon, reflections and 22-car stress |
| 1 | Hurricane Pass | Remaster | 3,314 m | Crests, tunnel exposure and reverb |
| 7 | Port Azure | New | 2,172 m | Bridge separation, harbour and water reflection |
| 2 | Riviera GP | Remaster | 2,365 m | Narrow street clearance and close walls |
| 4 | Apex International | New | 1,718 m | Braking boards, paired garages and passing |
| 5 | Verdant Valley | New | 1,978 m | Dense foliage, wet stone and fog |
| 6 | Solaris Circuit | New | 2,641 m | Warm terrain, night contrast and heat effects |

## 3. Runtime architecture

Create `Native/KartBlitz/KartBlitz.uproject` on a new native development branch. Preserve `main` and the current preview branch. Use Git LFS for binary assets with locking for shared maps. Keep editable source in `SourceArt/`, imports in `Content/KB/`, environment-specific defaults in `Config/`, and build profiles in `Build/`. Exclude generated caches, intermediate build files and release archives.

| Location | Responsibility |
|---|---|
| `Source/KBDrive` | C++ vehicle state, units, tyre forces, telemetry and tests. No UI, network transport or level dependencies. |
| `Source/KartBlitz` | Pawn, controllers, race rules, sessions, checkpoint queries, saves, AI, replication and UMG data binding. Game, Editor and dedicated Server targets share these modules. |
| `Source/KBEditor` | Editor-only spline importer, track validator, asset checks and cook reports. Exclude from packaged games. |
| `Content/KB/{Cars,Tracks,World,FX,Audio,UI,Data}` | Versioned primary assets, meshes, material instances, Niagara systems, MetaSounds, widgets and maps. One front end and one persistent race map per circuit. |

**State ownership.** Follow Epic’s [gameplay framework](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-framework-in-unreal-engine). Use a vehicle Pawn without a walking Character capsule. The authoritative GameMode owns admission, grid allocation, penalties, finishes and rewards. Replicate the countdown epoch, race phase, leader order, weather seed and surface changes through GameState. PlayerState carries durable racer ID, team, lap, sector and penalty totals across respawns. The Pawn owns transient motion, tyres, energy and damage-free contact recovery. Controllers express intent. Widgets read snapshots and dispatch commands.

- A GameInstance subsystem manages travel, sessions and versioned SaveGame slots. Keep graphics in GameUserSettings. Write profile backups before schema upgrades. A World subsystem builds the track query index, wetness cells, timing gates and pit reservations. A LocalPlayer subsystem owns bindings, UI focus and each camera.
- With [Enhanced Input](https://dev.epicgames.com/documentation/en-us/unreal-engine/enhanced-input-in-unreal-engine), switch between Menu, Race, Pit and Replay contexts per player. Normalize gas, brake and steering, apply dead zones and keyboard ramps, and queue edge-triggered requests. Clear latched pedals on focus loss. The pit overlay consumes its own four actions. Never pause an online race from one client.
- Use the [Asset Manager](https://dev.epicgames.com/documentation/en-us/unreal-engine/asset-management-in-unreal-engine) for vehicle, track, ruleset, weather and cosmetic Primary Data Assets. Soft-reference Preview, Race and HighDetail bundles. Load the selected track, collision and low-detail grid asynchronously before countdown. Warm materials and pipeline states. Stream scenery by track sector with look-ahead based on speed. Release handles on return to the paddock. Keep timing and collision resident for all active drivers.

### Driving, opponents and networking

**Handling choice.** Compare a stock [Chaos Vehicles](https://dev.epicgames.com/documentation/en-us/unreal-engine/chaos-vehicles) prototype with a custom four-contact arcade movement component on a Chaos body. Recommend the custom component if stock tuning cannot meet drift recovery, crest and latency tests. Allow one extra engineering sprint for this choice. Retain the same input and telemetry interfaces. Avoid running two force models simultaneously.

Start at a fixed 60 Hz physics step with interpolated presentation. Evaluate 120 Hz substeps only when kerb impacts or high-speed stability justify the CPU cost. Query suspension travel and contact normals, apply spring and damper forces, derive longitudinal and lateral slip, and limit their combined demand by load, compound, temperature and water. Add speed-sensitive steering, mild slip recovery, aero, drafting, DRS and boost. Convert metres to centimetres at one adapter. Test braking from 200 km/h, full-lock recovery, off-track re-entry, banking, airborne landings and two cars on different decks. Bound catch-up work and record missed steps.

Mount the chase camera 760 cm aft and 355 cm above the chassis as a starting reference. Match the source vertical 62° framing by aspect ratio rather than copying it into a horizontal FOV field. Keep yaw and lateral offset locked. Smooth only visual bumps and shorten the arm for obstruction. Recheck framing at 16:9, ultrawide and split-screen. Keep motion blur optional.

**Race rules.** Validate directional checkpoint sequences with elevation and track-layer IDs. Weather changes wetness per sector, traffic dries the line, and tyres query that same field. Generate one garage per pair with two service positions. A six-car race has three garages and 22 cars have eleven. Mark the entry 60 m in advance. Allow request cancellation before commitment. Guide the car along the lane at up to 72 km/h. Require four unique tyre confirmations and the minimum service time. Only authority can release the car. AI completes service automatically. A serviced lap cannot set a record.

**Hybrid AI.** Precompute curvature, slope, grip and safe speeds along multiple candidate lines. Fit braking curves from native dry and wet runs, then update a short-horizon planner at 10–20 Hz for overtakes, yellow zones, energy and pit choice. Feed the same controls as humans at the physics rate. Test on unseen weather seeds and traffic, tracking clean-lap rate, contacts, stalls and pace separation. Target at least 95 clean laps per 100 solo laps per circuit and monotonically faster median Rookie, Club and Pro times. Compare the [previous benchmarks](../../rewrite/PROGRESS.md) for context only.

**Online.** Keep simulation authoritative on a separate UE server. Start with 60 Hz simulation and 20 Hz timestamped snapshots. Predict the local vehicle, reconcile acknowledged inputs and interpolate remote states. Use stable IDs independent of seat order. Validate pit masks, grip, energy and checkpoint events server-side. Record periodic state keyframes alongside inputs for ghosts and replay correction. Do not assume bit-identical Chaos playback across hosts. Keep the existing service behind an adapter only for compatible profile data. Plan for a source-built server toolchain and separate hosting. Test 12 real participants before unlocking 22.

**C++ versus Blueprints.** Put anything affecting race outcomes, per-step cost, replication, saves or validation in tested C++. Use Blueprints for presentation, authored sequences, event responses, UMG layout and configuration. A designer may tune a tyre curve in a data asset. C++ evaluates and validates it. A tyre button can animate in Blueprint. It cannot grant a tyre change. Replace per-frame widget polling with race events and rate-limited telemetry.

## 4. Rendering direction and cost controls

Use the desktop deferred renderer, DX12 and Shader Model 6 on qualified hardware. Build three independently measured profiles. The reference is the same camera and weather seed on each profile. Compare screenshots and video from [the preview renderer](../../rewrite/src/view.ts) and [its effects](../../rewrite/src/effects.ts) with native frames at equivalent output resolution.

| Subject | Native treatment and visible improvement | Cost control |
|---|---|---|
| Body and hard surfaces | Model open vents, recessed grille cavities, wing brackets, wheel nuts, bevels and panel gaps in Blender. Use physical geometry where it changes silhouette or parallax. Bake small fasteners, carbon weave and shallow seams into tangent normals. | Use conventional LODs for moving assemblies. Swap distant cavities for baked dark interiors. |
| Paint and HDR lighting | Build a metallic base with masked decals, flake and a smooth dielectric top layer using [Clear Coat with dual normals](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-dual-normals-with-clear-coat-in-unreal-engine). The studio strip light should stay continuous across the glossy coat while the underneath flake breaks up. Use the existing HDR panorama in a garage Sky Light, calibrated area lights and a turntable. Outdoors use Sky Atmosphere, directional sun and a matching sky capture. | Reserve dual normals for nearby cars. Use simpler paint for the field and shared material instances for colours. |
| Road and buildings | Replace repetitive generated noise with calibrated asphalt aggregate, tyre rubber, normal-mapped brick, rust, moss and wet stone. Blend packed roughness with vertex-painted drainage and sector wetness. Dry aggregate stays matte. Puddles retain bright sign reflections and the racing line dries first. | Tile detail normals and trim sheets. Fade detail at distance. Share wetness parameters across sectors. |
| Geometry and shadows | Use [Nanite](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine) for dense static grandstands, facades, rocks and barriers. Use [Virtual Shadow Maps](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-shadow-maps-in-unreal-engine) on Quality for crisp suspension, fence and wing shadows. | Test moving casters and foliage cache invalidation. Supply conventional LODs, HLODs and cascaded shadows on the fallback renderer. Validate actual cooked permutations before promising live switching. |
| Indirect light and occlusion | Upgrade the preview’s screen-space bounce to [Lumen GI](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine) on Quality. Start with software tracing, mesh distance fields and sufficiently thick tunnel walls. Use explicit lights for neon spill. Look for reflected colour under awnings and readable tyre contact. | Use Sky Light, local probes, material cavity and SSAO on the lean path. Avoid stacking heavy AO over Lumen. Do not count on static lightmaps contributing while Lumen is active. |
| Wet-road and water reflections | Use [SSR](https://dev.epicgames.com/documentation/en-us/unreal-engine/screen-space-reflections-in-unreal-engine) with reflection captures on Performance. Use Lumen Reflections on Quality where stable. Test one [planar capture](https://dev.epicgames.com/documentation/en-us/unreal-engine/planar-reflections-in-unreal-engine) on the flat Neon City straight, harbour water or showroom. It should retain an off-camera sign as the car passes. | Planar rendering draws the scene again. Enable global clip-plane support and recompile for the experiment. Start at 50% linear resolution with restricted actors, distance and LOD. Exclude fog, particles and secondary captures. Only one active plane, no split-screen. Use a dedicated surface and fade back to the base method on slopes. Reject if the extra GPU cost exceeds 2 ms or the total frame target fails. |
| Sky, rain and beams | Replace procedural sky noise with Volumetric Clouds, a weather curve and [Volumetric Fog](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-fog-in-unreal-engine). Low-mounted wet-weather lamps use paired spotlights. Niagara emits rain, wheel spray and brake sparks. Lens droplets refract scene colour through animated normals behind the HUD. | Limit volumetric headlights to the player and nearest rival. Reduce scattering on sudden flashes to suppress temporal trails. Use sky cards, depth-faded cones and pooled spray on Low. Disable lens distortion independently. |
| Jungle and emissives | Use [PCG](https://dev.epicgames.com/documentation/en-us/unreal-engine/procedural-content-generation-framework-in-unreal-engine) with seeded slope, altitude and moisture masks to place thousands of trees, ferns and stones. Bake to spatially clustered ISM/HISM sets. Keep runoff, racing lines and signs clear. Test Niagara flame and glowing crystal props in the optional forest section. | Cull by cluster, use distant impostors, limit masked overlap and wind. Use emissive materials and thresholded bloom with only a few actual lights. Check visibility through fog. |
| Speed and final colour | Use correct vehicle and wheel velocities, short shutter-like motion blur, trackside parallax, engine load and wind to intensify the sense of 200 km/h. Preserve the fixed mount, readable braking boards and truthful speedometer. Use bounded exposure through tunnels, restrained neon bloom and one global [ACES-style filmic grade](https://dev.epicgames.com/documentation/en-us/unreal-engine/color-grading-and-the-filmic-tonemapper-in-unreal-engine). | Offer zero blur, reduced flashes and clean lens. The final scene look belongs to one post-process volume and filmic output transform. Composite sharp UI afterward. Avoid applying an additional baked ACES transform. |

**Recommended combinations.** Quality targets Lumen, Nanite, virtual shadows, restrained volumetrics and bloom with temporal upscaling. Planar reflections are a measured alternative for a flat hero surface. Performance uses SSR, probes and scaled shadows. Low preserves silhouette, tyre contact, wetness cues, braking signs and the vehicle light signature first. Disable planar captures, reduce fog and shadows, then reduce render scale before reducing simulation fidelity. Use Epic’s [Lumen performance guidance](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) to choose experiments. Its console examples are not PC measurements.

## 5. Asset pipeline

**Inventory.** The tracked [rb6.glb](../../rb6.glb) contains one mesh, six materials, five images and no skins or animation clips. It is separate from the procedural preview car. Verify ownership, scale and suitability before any reuse. The tracked [studio HDR](../../rewrite/src/studio.hdr) has a reproducible [Blender source script](../../rewrite/art/studio.py). I found no tracked FBX, Blend, WAV, OGG or MP3 source library in the reviewed tree.

1. **Record provenance.** Assign an asset ID, creator, usage rights, source path, import preset and checksum. Retain the original file. Test one chassis, one kerb and one sound before batch work. Do not ship uncleared art or real-world team branding.
2. **Build the car.** Use an original Blender master with non-destructive bevels, clean shading, real dimensions and explicit pivots. Keep body, front steering knuckles, four wheels and DRS flap distinct. Export static pieces or a single skeletal rig with named bones and sockets for hubs, lights and effects. Bake clips for authored pit crew and garage sequences. Drive steering, suspension and DRS from telemetry through an Animation Blueprint or component transforms. The source GLB has no animation to convert.
3. **Convert track data.** Export sampled centerline, width, elevation, banking, gates, DRS and sector IDs to a versioned interchange file. With source +Z forward and +X driver-left, map position to UE centimetres as `100 × (z, −x, y)`. Derive tangents and roll from transformed frames. Validate a left turn and the pit side before generating road sections. Use one-metre calibration geometry, separate simple collisions and smooth running surfaces. Test bridge and tunnel layer selection. Flag centerline deviations above 1% before intentional redesign.
4. **Import and inspect.** Take GLB through Blender for cleanup. Use a pinned [FBX pipeline](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-content-pipeline) for skeletal assets and repeatable static imports. Epic documents FBX 2020.2, so qualify Blender exports by round trip. Apply scale once, verify axes, UV seams, smoothing, tangent basis, collision, LOD screens and sockets. Use a separate lightmap UV only where baked lighting is planned. Keep the same IDs on reimport.
5. **Rebuild materials.** Import base colour in sRGB, tangent normals with normal compression, and linear packed occlusion, roughness and metallic channels in RGB. Flip the green channel once if the source is OpenGL convention. Start with 4K hero paint masks, 2K environment sets and 1K props with mips and per-tier texture limits. Recover colour choices and stripe parameters from the browser. Recreate shader graphs as native materials. Validate at grazing angles in dry and wet light.
6. **Rebuild sound and UI.** Translate the [Web Audio synthesis](../../rewrite/src/audio.ts) into MetaSounds driven by RPM, load, gear, speed and surface. Import licensed 48 kHz PCM WAV loops with clean loop points and one-shots as Sound Waves. Blend tyre slip, wind, wet spray, positional opponents and tunnel reverb. Prioritize the local engine when voices run out. Recreate the paddock, paints, upgrades, positions, minimap, timing and pit controls in UMG. Use licensed desktop font sources and retain attribution.
7. **Gate imports.** Run an editor validator for duplicate IDs, missing materials, excessive texture memory, invalid pivots and accidental complex collision. Run a packaged turntable and fixed-camera lap capture. Reject seams, drifting wheels, silent audio transitions, ghost shadows and visible streaming gaps before accepting a content batch.

## 6. Performance contract

These are **initial ceilings to test**, not guarantees. All tiers assume Windows 11 x64 on a supported build, current drivers, an SSD and 25 GB of free space for extraction and updates. Proposed supported minimum is a Core i5-10400 or Ryzen 5 3600, 16 GB RAM and GTX 1660 6 GB or equivalent. The older 16 GB i5 laptop is an additional qualification target until its GPU, driver, memory bandwidth and sustained power are identified. Check [Epic’s feature requirements](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine) separately from the game minimum.

| Test profile | Test hardware and output | Grid and target | GPU p95 | Draw calls / visible triangles |
|---|---|---|---:|---:|
| Laptop experiment | Actual i5 integrated GPU, 16 GB, 720p Low | 12 at 50–60 fps, 22 selectable | 18 ms | 650 / 0.65 M |
| Supported Low candidate | Proposed minimum, 900p Low | 12 at 60 fps, stress 22 | 15 ms | 950 / 1.2 M |
| Quality | Ryzen 5 5600, RTX 3060 12 GB, 16 GB RAM, 1080p output | 22 at 60 fps | 15 ms | 1,800 / 3 M |
| Performance | Ryzen 7 7800X3D, RTX 4070, 32 GB RAM, 1080p output | 22 at 120+ fps | 7.5 ms | 1,200 / 1.8 M |

Record actual internal resolution and upscaler. At 60 fps the frame period is 16.67 ms. Target game and render threads individually below 6 ms, including at most 3 ms of simulation on the game thread. At 120 fps target 3.5 ms per thread and 1.8 ms simulation. CPU and GPU overlap. Do not add their budgets. On Quality allocate 4 ms to geometry and shadows, 4 ms to indirect light and reflections, 2 ms to fog and particles, 3 ms to post and UI, and 2 ms reserve. Any planar capture must fit inside that envelope.

Count draw calls per whole rendered frame using RHI counters. Count visible conventional triangles in the main views, including both split views. Track Nanite visible clusters, rasterized triangles, shadow pages and capture passes separately. For a first split-screen budget share the Low or Performance frame allowance between views, cap each view’s effects and test 60 fps on the Quality machine. Target under 8 GB game working set on 16 GB systems and under 4.5 GB dedicated graphics use on a 6 GB card. Measure shared memory separately on integrated graphics.

**Measurement protocol.** Use packaged Development or Test builds for [Unreal Insights](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-insights-in-unreal-engine), GPU captures and RHI counters. Confirm pacing in Shipping. Record hardware, driver, build hash, settings, input replay and seed. Run three cold and three warm passes at the grid launch, wet city, forest, bridge, tunnel and pit stop. Include a 20-minute thermal run on battery and mains where applicable. Report average, p95, p99, 1% lows, peak memory and stalls. Require average at target, p95 frame time within 20 ms for laptop, 16.67 ms for 60 and 8.33 ms for 120, and no recurring post-warmup hitches over 50 ms. Verify lap timing with effects disabled and enabled. If the laptop misses the floor, preserve the browser edition and publish the measured native minimum.

## 7. Windows delivery and clean-machine verification

Use [Epic’s packaging workflow](https://dev.epicgames.com/documentation/en-us/unreal-engine/packaging-your-project) and [project packaging settings](https://dev.epicgames.com/documentation/unreal-engine/project-section-of-the-unreal-engine-project-settings?lang=en-US). Record all release options in source-controlled settings and an AutomationTool BuildCookRun profile. A portable UE game typically needs its staged files. Copying the EXE alone breaks that contract.

| Stage | Configuration and evidence |
|---|---|
| Build | Pin engine patch, Windows SDK, Visual Studio toolchain and plugin versions. Build Win64 Game Development for each milestone and Shipping for candidates. Build the dedicated server separately. Record revision, target, dependency versions and successful build log. |
| Cook | Set the Game Default Map to the paddock. Explicitly include the front end, showroom if separate, all released race maps and soft-referenced bundles through cook rules. Cook by the book for Windows with tested shader formats, localization, Niagara, audio, inputs and quality variants. Audit missing assets, editor references and shader compilation stalls. |
| Stage | Enable Pak and Io Store, compression and Include Prerequisites Installer. Perform a clean full rebuild for release. Stage only required runtime plugins. Retain symbols and crash diagnostics privately. Verify in-game quit, settings and safe graphics recovery because Shipping lacks the normal developer console. |
| Archive | Preserve the generated root launcher, game and Engine subdirectories, Win64 binaries, plugin DLLs, configuration, shader libraries, .pak, .utoc and .ucas files as staged. Include required third-party notices. Produce a versioned ZIP, file manifest and SHA-256 checksums. Sign only with approved publisher credentials. Retain the previous archive for rollback. |
| Dependencies | Verify the staged UE prerequisite installer covers the required Microsoft Visual C++ x64 runtime and applicable DirectX components for the pinned build. Inventory additional plugin runtimes and graphics driver requirements. Expect a possible one-time authorized prerequisite installation. The game should need no UE editor, Epic launcher, Blender, browser, Node, Electron or development SDK. |
| User data | Store settings, saves and logs under the per-user Saved location. Launch from a read-only application folder. Moving the folder leaves user data on the original PC. Treat opt-in save export as a separate feature. |

**Release test on a clean Windows PC**

1. Restore a clean supported Windows image with a compatible GPU driver and no development tools. Test the unmodified ZIP under a standard local account. Verify checksum, extract to a path containing spaces and start from the root launcher. Record missing-prerequisite behaviour before and after the documented installation.
2. Disconnect networking. Confirm paddock, controller and keyboard input, audio, graphics recovery, garage, a complete offline race, four-button tyre change, save, quit and relaunch. Load every circuit and weather preset. Check for missing assets and broken soft references.
3. Move the complete folder to a second path and repeat with a separate user profile. Confirm fresh defaults, no hard-coded workstation paths and isolation between saves. Verify a version upgrade and rollback on copies of test saves.
4. Reconnect to an isolated test server, run two clients and then the 12-human gate, force a disconnect, reconnect and check results. Compare authoritative finish order and pit state. Keep server credentials out of the client.
5. Retain archive hash, dependency inventory, GPU report, captured run, failure logs and pass sheet. A successful editor session or packaged run on the development computer alone cannot certify portability.

## 8. Ordered playable milestones

Every milestone ends in a runnable versioned Win64 folder, a launch smoke test, a short recorded playthrough and a list of measured regressions. Keep the last accepted build available. These are estimates for the assumed team, with scope and schedule reviewed after M2.

| Milestone | Estimated elapsed work | Runnable outcome and exit gate |
|---|---:|---|
| M0 · Native foundation | 1–2 weeks | Launch a packaged paddock, enter a greybox loop, steer a test Pawn and quit. Verify a clean second PC, build reproducibility, save path and baseline GPU compatibility. |
| M1 · First complete lap | 2–3 weeks | Drive Sunset Speedway from grid to results. Compare both movement options with recorded inputs. Lock the handling choice after braking, kerb, recovery, hub alignment, camera projection and 30/60/120 frame-rate tests pass. |
| M2 · Visual proof | 2–4 weeks | Race one finished car through a wet Neon City section and inspect it in the garage. Compare Low, Performance and Quality captures for wetness, paint, shadows, headlights, fog, lens effects, SSR and one planar surface. Reject combinations that exceed budget. |
| M3 · Race weekend | 3–5 weeks | Play Quick, Custom, Shootout and Time Trial. Run 4, 6, 12 and 22 cars. Verify garage counts, AI passing, weather transitions, lap validity, DRS, energy and pit release. Require a 20-minute stable race and the solo AI gates. |
| M4 · Player experience | 2–4 weeks | Ship the familiar paddock, garage, full cosmetic channels, upgrades, settings, hybrid audio, records, ghosts and two-player split-screen in the test build. Check independent controls, save upgrades, controller navigation and equal competitive performance. |
| M5 · Connected races | 3–6 weeks | Pair a client build with an isolated server. Verify 2 then 12 people, AI fill up to 22 total, late disconnect and recovery, and results under 50/100/150 ms round trip with 0–3% packet loss. Keep 22 humans experimental until measured. |
| M6 · All circuits | 5–9 weeks | Finish all eight, including remastered routes, bridge and tunnel tests, dense forest, reflective harbour and final AI calibration. Run the same dry, wet and changing-weather replay matrix per track. Check all grid positions and pit stalls. |
| M7 · Release candidate | 2–4 weeks | Clean Shipping cook, portable archive, offline and online acceptance, thermal runs, accessibility checks, rollback rehearsal and an independent clean-machine report. Publish only after approved release gates pass. |

**Planning range.** Sequential arithmetic is 20–37 weeks for the stated team. This excludes waiting for hosting, rights clearance, external testers or hardware. The production risk is concentrated in road authoring, vehicle feel, network correction and repeated performance qualification. Parallelize prop and sound creation once units and asset contracts are stable.

## 9. Decisions and failure responses

| Decision | Recommended default | Trigger for a change |
|---|---|---|
| Native hardware floor | Qualify the actual i5 early and keep an independent lightweight browser edition. | If even greybox Low misses 50 fps, choose a higher minimum or fund a dedicated low-end renderer before building eight tracks. |
| Distribution contract | Relocatable folder and standard prerequisites. | A literal one-file, no-install requirement blocks this packaging plan. Resolve at M0 before committing to distribution. |
| Driving and legacy records | Arcade world physics, versioned native leaderboards and optional legacy cosmetic import. | If direct times must remain comparable, fund a separate legacy ruleset. Do not mix incompatible results. |
| Art pipeline and rights | Original Blender chassis with procedural circuit tools. | Only accept existing models after rights and topology review. Use Cinema 4D if an artist needs it and the calibration export passes. |
| Reflection and lighting cost | Quality uses Lumen. Performance uses SSR. Planar is local and conditional. | If screen edges pop, test probes or the local plane. If GPU time rises, remove that capture first. Check tunnel leakage, temporal trails and neon clipping. |
| Online scope | Budget a separate authoritative server and test 12 humans. | Hosting costs, accounts and legacy cross-play require explicit decisions. If blocked, retain offline builds and keep the online gate open. |
| Content ambition | Prioritize car detail, readable roads and the four remasters plus four new layouts. | If environment production falls behind, simplify decorative variants before cutting race mechanics or circuits. |

**First review.** Bring the pinned build manifest, one clean-PC launch report, a Sunset handling comparison and a wet Neon City GPU capture. The decision to scale art production depends on those results. This document specifies the rebuild and its acceptance tests. Native implementation, hardware qualification, hosting and release verification are outstanding.
