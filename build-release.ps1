param(
    [string]$Version = "",
    [string]$Configuration = "Release"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$VersionFile = Join-Path $Root "VERSION"
$SetupDir = Join-Path $Root "setup"
$DistDir = Join-Path $Root "dist"
$Csproj = Join-Path $Root "CSSynergyX.FileGlance.PageExtension\CSSynergyX.FileGlance.PageExtension.csproj"
$AssemblyInfo = Join-Path $Root "CSSynergyX.FileGlance.PageExtension\Properties\AssemblyInfo.cs"

if ([string]::IsNullOrWhiteSpace($Version)) {
    if (Test-Path $VersionFile) {
        $Version = (Get-Content $VersionFile -Raw).Trim()
    } else {
        $Version = "1.0"
    }
}

# Normalize to 4-part .NET assembly version (e.g. 1.1 -> 1.1.0.0)
$Parts = @($Version -replace '[^0-9.]', '' -split '\.' | Where-Object { $_ -ne '' })
while ($Parts.Count -lt 4) { $Parts += '0' }
$AssemblyVer = ($Parts[0..3]) -join '.'

if (Test-Path $AssemblyInfo) {
    $Content = Get-Content $AssemblyInfo -Raw
    $Updated = $Content `
        -replace '\[assembly:\s*AssemblyVersion\("[^"]*"\)\]', "[assembly: AssemblyVersion(""$AssemblyVer"")]" `
        -replace '\[assembly:\s*AssemblyFileVersion\("[^"]*"\)\]', "[assembly: AssemblyFileVersion(""$AssemblyVer"")]"
    if ($Updated -ne $Content) {
        Set-Content -Path $AssemblyInfo -Value $Updated -NoNewline
        Write-Host "==> Updated AssemblyInfo.cs to $AssemblyVer" -ForegroundColor Cyan
    }
}

Write-Host "==> Syncing setup/ assets to dist/..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path (Join-Path $DistDir "docs") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $DistDir "xml") | Out-Null
Copy-Item -Path (Join-Path $SetupDir "docs\*") -Destination (Join-Path $DistDir "docs\") -Recurse -Force
Copy-Item -Path (Join-Path $SetupDir "xml\*") -Destination (Join-Path $DistDir "xml\") -Recurse -Force

# Stage directory for release ZIP
$StageDir = Join-Path $Root ".release-stage"
if (Test-Path $StageDir) { Remove-Item $StageDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null
Copy-Item -Path (Join-Path $DistDir "docs") -Destination $StageDir -Recurse -Force
Copy-Item -Path (Join-Path $DistDir "xml") -Destination $StageDir -Recurse -Force

# Try to build the C# PageExtension DLL if MSBuild is available
$MsBuild = $null
$VsWhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path $VsWhere) {
    $MsBuild = & $VsWhere -latest -requires Microsoft.Component.MSBuild -find "MSBuild\**\Bin\MSBuild.exe" | Select-Object -First 1
}
if (-not $MsBuild) {
    $Cmd = Get-Command msbuild -ErrorAction SilentlyContinue
    if ($Cmd) { $MsBuild = $Cmd.Source }
}

if ($MsBuild -and (Test-Path $Csproj)) {
    Write-Host "==> Building PageExtension ($Configuration) with MSBuild..." -ForegroundColor Cyan
    & $MsBuild $Csproj /p:Configuration=$Configuration /p:PostBuildEvent= /nologo /v:minimal
    if ($LASTEXITCODE -eq 0) {
        $BinOut = Join-Path $Root "CSSynergyX.FileGlance.PageExtension\bin\$Configuration\CSSynergyX.FileGlance.PageExtension.dll"
        if (Test-Path $BinOut) {
            $StageBin = Join-Path $StageDir "bin"
            New-Item -ItemType Directory -Force -Path $StageBin | Out-Null
            Copy-Item -Path $BinOut -Destination $StageBin -Force
        }
    } else {
        Write-Warning "MSBuild exited with code $LASTEXITCODE. Packaging docs/ and xml/ only."
    }
} else {
    Write-Warning "MSBuild not found. Packaging docs/ and xml/ only (compile CSSynergyX.FileGlance.slnx in Visual Studio to include bin/)."
}

Get-ChildItem -Path $DistDir -Filter "SynergyX-FileGlance-*.zip" -ErrorAction SilentlyContinue | Remove-Item -Force
$ZipPath = Join-Path $DistDir "SynergyX-FileGlance-$Version.zip"
Compress-Archive -Path (Join-Path $StageDir "*") -DestinationPath $ZipPath -Force
Remove-Item $StageDir -Recurse -Force

Write-Host "==> Done: $ZipPath" -ForegroundColor Green
