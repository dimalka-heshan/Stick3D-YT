param([ValidateSet('swangle','angle')][string]$Gl = 'swangle')
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Push-Location (Join-Path $projectRoot 'engine')
try {
    Get-Command node,npm -ErrorAction Stop | Out-Null
    node --version
    npm ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed; see errors above.' }
    npx remotion browser ensure
    if ($LASTEXITCODE -ne 0) { throw 'Chromium installation failed.' }
    # The supplied Remotion downloader exited with an incomplete extraction on Node 26.
    # Validate the entire cached archive before trying to execute Chromium.
    $archive = Join-Path $PWD 'node_modules/.remotion/chrome-headless-shell/chrome-headless-shell-win64.zip'
    $destination = Join-Path $PWD 'node_modules/.remotion/chrome-headless-shell/win64'
    if (Test-Path -LiteralPath $archive) {
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $zip = [IO.Compression.ZipFile]::OpenRead($archive)
        $incomplete = $false
        try {
            foreach ($entry in $zip.Entries) {
                if ($entry.FullName.EndsWith('/')) { continue }
                $target = [IO.Path]::GetFullPath((Join-Path $destination $entry.FullName))
                if (-not $target.StartsWith([IO.Path]::GetFullPath($destination) + [IO.Path]::DirectorySeparatorChar)) { throw 'Unsafe archive entry.' }
                if (-not (Test-Path -LiteralPath $target) -or (Get-Item -LiteralPath $target).Length -ne $entry.Length) { $incomplete = $true }
            }
        } finally { $zip.Dispose() }
        if ($incomplete) {
            Write-Host 'Repairing incomplete Chromium extraction from the existing downloaded ZIP.'
            Expand-Archive -LiteralPath $archive -DestinationPath $destination -Force
        }
    }
    $env:STICK3D_GL = $Gl
    npm run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'Typecheck failed.' }
    npm test
    if ($LASTEXITCODE -ne 0) { throw 'Tests failed.' }
    node scripts/stills.mjs . Main ../99-exports/setup-check 0.5 20
    if ($LASTEXITCODE -ne 0) { throw 'Software/GPU render check failed; no success assumed.' }
    Write-Host "V5 graphics setup verified with $Gl. This script does not install the optional voice pipeline."
} finally { Pop-Location }
