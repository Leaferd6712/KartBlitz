[CmdletBinding()]
param(
    [string]$EngineRoot = $env:UE_ROOT,
    [ValidateSet('Development','Shipping')][string]$Configuration = 'Development'
)
$ErrorActionPreference = 'Stop'
$native = Split-Path -Parent $PSScriptRoot
$project = Join-Path $native 'KartBlitz/KartBlitz.uproject'
$descriptor = Get-Content -Raw $project | ConvertFrom-Json
if (!$EngineRoot) {
    $EngineRoot = Join-Path $env:ProgramFiles "Epic Games/UE_$($descriptor.EngineAssociation)"
}
$build = Join-Path $EngineRoot 'Engine/Build/BatchFiles/Build.bat'
$uat = Join-Path $EngineRoot 'Engine/Build/BatchFiles/RunUAT.bat'
$version = Join-Path $EngineRoot 'Engine/Build/Build.version'
foreach ($path in @($build,$uat,$version)) {
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Unreal Engine toolchain missing at $path. Supply -EngineRoot for UE $($descriptor.EngineAssociation)."
    }
}
$engine = Get-Content -Raw $version | ConvertFrom-Json
if ("$($engine.MajorVersion).$($engine.MinorVersion)" -ne $descriptor.EngineAssociation) {
    throw 'Engine series differs from KartBlitz.uproject. Review compatibility before upgrading.'
}
$out = Join-Path $native "Artifacts/$Configuration/$(Get-Date -Format yyyyMMdd-HHmmss)"
& $build KartBlitzEditor Win64 Development "-Project=$project" -WaitMutex
if ($LASTEXITCODE -ne 0) { throw "Editor build failed ($LASTEXITCODE)" }
& $uat BuildCookRun "-project=$project" -platform=Win64 "-clientconfig=$Configuration" -noP4 -unattended -build -cook -stage -pak -iostore -compressed -prereqs -archive "-archivedirectory=$out" -utf8output
if ($LASTEXITCODE -ne 0) { throw "BuildCookRun failed ($LASTEXITCODE)" }
$files = Get-ChildItem -LiteralPath $out -File -Recurse
foreach ($pattern in @('KartBlitz.exe','*.utoc','*.ucas','*.pak','UEPrereqSetup_x64.exe')) {
    if (!($files | Where-Object Name -Like $pattern)) { throw "Archive missing $pattern" }
}
Copy-Item -LiteralPath $version -Destination (Join-Path $out 'EngineVersion.json')
$files | Get-FileHash -Algorithm SHA256 | ForEach-Object {
    '{0}  {1}' -f $_.Hash,$_.Path.Substring($out.Length+1)
} | Set-Content (Join-Path $out 'SHA256SUMS.txt')
Write-Output "Staged build for manual verification at $out"
