$ErrorActionPreference = 'Stop'

$pidFile = Join-Path $PSScriptRoot '.arise-pids.json'
if (-not (Test-Path $pidFile)) {
  Write-Warning 'No Arise Farms process record was found.'
  exit 0
}

$pids = Get-Content $pidFile -Raw | ConvertFrom-Json
foreach ($pid in @($pids.backendPid, $pids.frontendPid)) {
  if ($pid) {
    $process = Get-Process -Id $pid -ErrorAction SilentlyContinue
    if ($process) {
      Stop-Process -Id $pid -Force
      Write-Host "Stopped Arise process $pid"
    }
  }
}
Remove-Item $pidFile -Force
