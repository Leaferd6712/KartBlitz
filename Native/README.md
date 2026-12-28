# KartBlitz native development

[Rebuild plan](../docs/planning/KartBlitz-UE5-Rebuild.md) · M0 foundation · Sunset Speedway solo practice

This branch contains a new Unreal C++ project. It does not load the browser game. UE 5.8 is the provisional toolchain series. The initial track and paddock are constructed at runtime on the Engine Entry map, so no editor-created binary map is required for the first compile.

## Playtest checklist

- [x] Isolate native source and content rules from the browser build.
- [x] Import Sunset from the existing sampler and validate all 718 segment seams.
- [x] Run the native motion test on Windows. It verifies braking, steering direction, off-track invalidation, timing gates, fixed-step consistency at 30/60/120 Hz and two clean scripted laps.
- [ ] Compile the Editor and Game targets using the UE toolchain.
- [ ] Launch the Development build. Verify a readable two-panel paddock, visible track, stable chase framing and centered hubs.
- [ ] Drive, brake, restart, leave the track, complete a clean lap and return to the paddock. Verify the record after quitting and relaunching.
- [ ] Check gamepad controls and camera framing at two aspect ratios.
- [ ] Record a clean second-PC launch, graphics adapter, driver, frame time, save path, prerequisites and archive checksum. Repeat the build from a clean checkout.

## Test the independent C++ simulation

Use Node 24 and Zig 0.14.1 from the repository root. Pass an absolute Zig executable path to the script, or use a project-local installation under `Native/.tools/ziglang`. No Python, Node or Zig runtime is required by the game.

```powershell
./Native/Tools/Test-Drive.ps1 -Zig 'C:\Tools\zig\zig.exe'
```

The test runs the same KBDrive motion source as the Pawn. The test executable has no windows or graphics. The scripted driver targets 12 m/s to check connectivity and lap rules. Its lap time is unrelated to competitive AI benchmarks. Regenerate the checked-in sample file with `node Native/Tools/export-sunset.mjs` only when intentionally changing the layout.

## Build on an authorized development computer

Install Unreal Engine 5.8 with Windows platform support and the compatible Visual Studio C++ game development workload and Windows SDK. The build script checks the engine series, builds the Editor target, then cooks and stages Win64 via AutomationTool. Use PowerShell 7 from the repository root.

```powershell
./Native/Tools/Build-Windows.ps1 -EngineRoot 'C:\Program Files\Epic Games\UE_5.8'
```

Inspect the newest timestamped folder under `Native/Artifacts/Development`. Retain all staged files together. Confirm prerequisites, launch the root KartBlitz executable, and compare the saved archive manifest on the clean test PC. Test the Development build before using the Shipping profile. The Server target is defined for subsequent work and requires an appropriate source-built engine for dedicated server deployment.

| Action | Keyboard | Xbox-style controller |
| --- | --- | --- |
| Enter practice | Enter | A |
| Accelerate and brake | W and S | Right and left triggers |
| Turn | A and D | Left stick |
| Reset current run | R | X |
| Return to paddock or quit from paddock | Escape | B |

Prototype records use the separate `KB_Sunset_Prototype_1` SaveGame slot. The current car uses an arcade planar motion model with banked surface sampling and logical boundaries. It has no suspension solver, rigid-body collision or network prediction. M1 compares this handling reference with Chaos before finalizing physics. A later track import pipeline replaces the runtime greybox. This branch has no dependency on the browser preview server.
