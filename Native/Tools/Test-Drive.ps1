[CmdletBinding()]
param([string]$Zig)
$ErrorActionPreference = 'Stop'
$native = Split-Path -Parent $PSScriptRoot
if (!$Zig) { $Zig = Join-Path $native '.tools/ziglang/zig.exe' }
Push-Location $native
try {
    & node Tools/export-sunset.mjs --check
    if ($LASTEXITCODE -ne 0) { throw 'Sunset export check failed' }
    New-Item -ItemType Directory -Path Artifacts -Force | Out-Null
    $env:ZIG_LOCAL_CACHE_DIR = Join-Path $native '.cache/local'
    $env:ZIG_GLOBAL_CACHE_DIR = Join-Path $native '.cache/light'
    & $Zig cc -x c++ -nostdlib++ -fno-exceptions -fno-rtti -std=c++20 -Wall -Wextra -Werror -DKBDRIVE_API= -IKartBlitz/Source/KBDrive/Public KartBlitz/Source/KBDrive/Private/KBMotion.cpp Tests/Motion.cpp -o Artifacts/MotionTest.exe
    if ($LASTEXITCODE -ne 0) { throw "C++ test compilation failed ($LASTEXITCODE)" }
    & .\Artifacts\MotionTest.exe
    if ($LASTEXITCODE -ne 0) { throw "Driving test failed ($LASTEXITCODE)" }
} finally {
    Pop-Location
}
