$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$DistDir = Join-Path $FrontendDir "dist"
$DataDir = Join-Path $ProjectRoot "data"
$PidFile = Join-Path $DataDir "truck_insights.pid"
$LogFile = Join-Path $DataDir "truck_insights_server.log"
$ErrFile = Join-Path $DataDir "truck_insights_server.err.log"
$PythonExe = Join-Path $BackendDir ".venv\Scripts\python.exe"
$Port = 8000
$Url = "http://127.0.0.1:$Port"
$HealthUrl = "$Url/api/health"

function Open-TruckInsights {
    $ChromePaths = @(
        "C:\Program Files\Google\Chrome\Application\chrome.exe",
        "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
    )

    foreach ($ChromePath in $ChromePaths) {
        if (Test-Path $ChromePath) {
            Start-Process $ChromePath $Url
            return
        }
    }

    Start-Process $Url
}

if (-not (Test-Path $DataDir)) {
    New-Item -ItemType Directory -Path $DataDir | Out-Null
}

$PortInUse = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($PortInUse) {
    try {
        $Health = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 2
        if ($Health.status -eq "ok") {
            try {
                $HomeResponse = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
                if ($HomeResponse.Content -like "*Truck Insights*" -or $HomeResponse.Content -like "*<div id=`"root`">*") {
                    Write-Host "Truck Insights is already running at $Url." -ForegroundColor Green
                    Open-TruckInsights
                    exit 0
                }
            } catch {
                Write-Host "Port $Port has a backend health response, but the built frontend is not being served." -ForegroundColor Yellow
                Write-Host "Stop the old backend process, then run Start Truck Insights.bat again."
                exit 1
            }
        }
    } catch {
        Write-Host "Port $Port is already in use by another app." -ForegroundColor Yellow
        Write-Host "Close the other app or choose a different port before starting Truck Insights."
        exit 1
    }

    Write-Host "Port $Port is already in use and did not return the expected Truck Insights health response." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path $PythonExe)) {
    Write-Host "Backend virtual environment was not found." -ForegroundColor Yellow
    Write-Host "Expected: $PythonExe"
    Write-Host "Run Setup First Time.bat, then start Truck Insights again."
    exit 1
}

if (-not (Test-Path $DistDir)) {
    Write-Host "Frontend build is missing at $DistDir." -ForegroundColor Yellow
    Write-Host "Run Setup First Time.bat or ask the developer to prepare the portable package again."
    exit 1
}

Set-Location $BackendDir
Write-Host "Starting Truck Insights local production at $Url" -ForegroundColor Green
$Process = Start-Process -FilePath $PythonExe -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port $Port" -WindowStyle Hidden -RedirectStandardOutput $LogFile -RedirectStandardError $ErrFile -PassThru
Set-Content -Path $PidFile -Value $Process.Id
Start-Sleep -Seconds 3
Open-TruckInsights
Write-Host "Server PID: $($Process.Id)"
Write-Host "Use Stop Truck Insights.bat to stop this local production server."
