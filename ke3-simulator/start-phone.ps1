param([switch]$Local)

$ErrorActionPreference = 'Stop'

if ($Local) {
    $port = if ($env:KE3_PORT) { $env:KE3_PORT } else { '8766' }
    $localUrl = "http://127.0.0.1:$port/"
    try {
        $existing = Invoke-WebRequest -Uri $localUrl -Method Head -UseBasicParsing -TimeoutSec 2
        if ($existing.Headers['X-KE3-Simulator'] -eq '1') {
            Start-Process $localUrl
            exit 0
        }
    } catch { }
}

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
$nodePath = if ($nodeCommand) { $nodeCommand.Source } else { $null }

if (-not $nodePath) {
    $runtime = @(Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue) |
        Sort-Object Version -Descending | Select-Object -First 1
    if ($runtime) {
        $candidate = Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe'
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { $nodePath = $candidate }
    }
}

if (-not $nodePath) {
    Write-Host 'Node.js was not found. Run this launcher from a terminal with Node.js on PATH.'
    exit 1
}

[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$runMode = if ($Local) { '--open' } else { '--lan' }
& $nodePath (Join-Path $PSScriptRoot 'serve.cjs') $runMode
exit $LASTEXITCODE
