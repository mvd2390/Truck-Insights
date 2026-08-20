$ProjectRoot = Split-Path -Parent $PSScriptRoot
$PidFile = Join-Path $ProjectRoot "data\truck_insights.pid"

if (-not (Test-Path $PidFile)) {
    Write-Host "No Truck Insights PID file found. Nothing was stopped." -ForegroundColor Yellow
    exit 0
}

$PidText = (Get-Content -Path $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1).Trim()
if (-not $PidText) {
    Remove-Item -Path $PidFile -Force
    Write-Host "Empty PID file removed. Nothing was stopped." -ForegroundColor Yellow
    exit 0
}

$Process = Get-Process -Id ([int]$PidText) -ErrorAction SilentlyContinue
if (-not $Process) {
    Remove-Item -Path $PidFile -Force
    Write-Host "Stale PID file removed. The Truck Insights server was not running." -ForegroundColor Yellow
    exit 0
}

$ProcessDetails = Get-CimInstance Win32_Process -Filter "ProcessId = $($Process.Id)" -ErrorAction SilentlyContinue
$CommandLine = $ProcessDetails.CommandLine
if ($CommandLine -notlike "*uvicorn*" -or $CommandLine -notlike "*app.main:app*") {
    Write-Host "PID file points to a process that does not look like Truck Insights." -ForegroundColor Yellow
    Write-Host "Nothing was stopped. PID: $($Process.Id)"
    exit 1
}

Stop-Process -Id $Process.Id
Remove-Item -Path $PidFile -Force
Write-Host "Truck Insights local production server stopped." -ForegroundColor Green
