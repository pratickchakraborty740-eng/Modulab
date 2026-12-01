# Starts ModuLab (production frontend + FastAPI backend) on a single port (8000)
# Accessible on this laptop (http://localhost:8000) and on the same Wi-Fi/Hotspot.

$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\frontend"
Write-Host "Building production frontend..." -ForegroundColor Cyan
npm run build

Set-Location "$PSScriptRoot\backend"
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.InterfaceAlias -notlike '*Loopback*' -and $_.IPAddress -notlike '169.254.*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)

Write-Host ""
Write-Host "ModuLab Unified Server starting:" -ForegroundColor Green
Write-Host "  Localhost : http://localhost:8000"
if ($lanIp) {
  Write-Host "  Wi-Fi/LAN : http://${lanIp}:8000"
}
Write-Host ""

python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --env-file .env
