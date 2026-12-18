$ErrorActionPreference = 'Stop'

function Get-PrivateIpv4 {
  $network = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
      $_.IPAddress -match '^(10|192\.168)\.' -or
      $_.IPAddress -match '^172\.(1[6-9]|2[0-9]|3[01])\.'
    } |
    Where-Object {
      $_.InterfaceAlias -notmatch 'Loopback|WSL|Virtual|Hyper-V|VPN'
    } |
    Sort-Object InterfaceMetric |
    Select-Object -First 1
  if ($network) { return $network.IPAddress }
  return $null
}

$root = $PSScriptRoot
$envFile = Join-Path $root 'server\.env'
if (-not (Test-Path $envFile)) {
  throw "Missing server\.env. Copy server\.env.example to server\.env and configure it first."
}
@('DATABASE_URL','SESSION_SECRET') | ForEach-Object {
  $value = (Get-Content $envFile -ErrorAction SilentlyContinue |
    Where-Object { $_ -match "^$_=" } |
    Select-Object -First 1)
  if (-not $value -or $value -match 'replace-with|paste') {
    throw "server\.env is missing or contains placeholders for $_."
  }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js is not available on PATH.'
}

$ipv4 = Get-PrivateIpv4
if (-not $ipv4) {
  throw 'No private IPv4 address was detected. Connect to a Wi-Fi or Ethernet network and retry.'
}

$apiPortInUse = (Test-NetConnection -ComputerName 127.0.0.1 -Port 3000 -WarningAction SilentlyContinue).TcpTestSucceeded
if ($apiPortInUse) {
  throw 'Port 3000 is already in use. Stop the existing API or set a different PORT.'
}
$frontendPortInUse = (Test-NetConnection -ComputerName 127.0.0.1 -Port 5173 -WarningAction SilentlyContinue).TcpTestSucceeded
if ($frontendPortInUse) {
  throw 'Port 5173 is already in use. Stop the existing frontend or set a different FRONTEND_PORT.'
}

$backend = Start-Process -FilePath 'node.exe' `
  -ArgumentList (Join-Path $root 'server\src\server.js') `
  -WorkingDirectory $root `
  -PassThru `
  -WindowStyle Minimized
$frontend = Start-Process -FilePath 'node.exe' `
  -ArgumentList (Join-Path $root 'node_modules\vite\bin\vite.js'), '--host', '0.0.0.0', '--port', '5173' `
  -WorkingDirectory $root `
  -PassThru `
  -WindowStyle Minimized

$pidFile = Join-Path $root '.arise-pids.json'
@{ backendPid = $backend.Id; frontendPid = $frontend.Id } |
  ConvertTo-Json |
  Set-Content -Path $pidFile -Encoding UTF8

Write-Host "Frontend: http://$ipv4`:5173"
Write-Host "Backend:  http://$ipv4`:3000"
Write-Host 'Network Access page: http://' + $ipv4 + ':5173/network-access'
Write-Host 'Stop with: .\stop-arise.ps1'
