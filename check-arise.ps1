$ErrorActionPreference = 'SilentlyContinue'

function Test-TcpPort {
  param([string]$Address, [int]$Port)
  return (Test-NetConnection -ComputerName $Address -Port $Port -WarningAction SilentlyContinue).TcpTestSucceeded
}

$root = $PSScriptRoot
$ipv4 = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object {
    ($_.IPAddress -match '^(10|192\.168)\.' -or $_.IPAddress -match '^172\.(1[6-9]|2[0-9]|3[01])\.') -and
    $_.InterfaceAlias -notmatch 'Loopback|WSL|Virtual|Hyper-V|VPN'
  } |
  Sort-Object InterfaceMetric |
  Select-Object -First 1 -ExpandProperty IPAddress

Write-Host "Host IPv4: $ipv4"
Write-Host "Frontend:  http://$ipv4`:5173"
Write-Host "Backend:   http://$ipv4`:3000"
Write-Host "Frontend port 5173: $(Test-TcpPort $ipv4 5173)"
Write-Host "Backend port 3000: $(Test-TcpPort $ipv4 3000)"

if (Test-Path (Join-Path $root 'server\.env')) {
  Write-Host 'Environment: server\.env present'
} else {
  Write-Warning 'Environment: server\.env is missing'
}
