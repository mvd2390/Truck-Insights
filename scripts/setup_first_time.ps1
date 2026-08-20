$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$DataDir = Join-Path $ProjectRoot "data"
$ExportsDir = Join-Path $ProjectRoot "exports"
$BackupsDir = Join-Path $ProjectRoot "backups"
$VenvDir = Join-Path $BackendDir ".venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
$Requirements = Join-Path $BackendDir "requirements.txt"
$DistDir = Join-Path $FrontendDir "dist"

function Get-PythonCommand {
    $PyLauncher = Get-Command py -ErrorAction SilentlyContinue
    if ($PyLauncher) {
        return @("py", "-3")
    }

    $Python = Get-Command python -ErrorAction SilentlyContinue
    if ($Python) {
        return @("python")
    }

    return $null
}

function Test-VenvWorks {
    param([string]$PythonPath)

    # The virtual environment is only usable if its python.exe both exists and
    # actually runs. A .venv copied from another computer can have python.exe
    # present but point at a Python install that does not exist on this PC.
    if (-not (Test-Path $PythonPath)) {
        return $false
    }

    try {
        & $PythonPath -c "import sys" 2>$null | Out-Null
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    }
}

foreach ($Folder in @($DataDir, $ExportsDir, $BackupsDir)) {
    if (-not (Test-Path $Folder)) {
        New-Item -ItemType Directory -Path $Folder | Out-Null
    }
}

$PythonCommand = Get-PythonCommand
if (-not $PythonCommand) {
    Write-Host "Python 3.10+ is required. Install Python first, then run this again." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path $Requirements)) {
    Write-Host "Backend requirements file was not found: $Requirements" -ForegroundColor Red
    exit 1
}

if (-not (Test-VenvWorks $VenvPython)) {
    if (Test-Path $VenvDir) {
        Write-Host "Backend virtual environment is missing or was copied from another computer. Recreating backend\.venv..." -ForegroundColor Yellow
        Remove-Item -Path $VenvDir -Recurse -Force
    } else {
        Write-Host "Creating backend virtual environment..." -ForegroundColor Cyan
    }

    if ($PythonCommand.Length -gt 1) {
        & $PythonCommand[0] $PythonCommand[1] -m venv $VenvDir
    } else {
        & $PythonCommand[0] -m venv $VenvDir
    }
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Could not create backend virtual environment." -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

Write-Host "Installing backend Python packages..." -ForegroundColor Cyan
Write-Host "This may require internet if packages are not already cached."
& $VenvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) {
    Write-Host "pip upgrade failed." -ForegroundColor Red
    exit $LASTEXITCODE
}

& $VenvPython -m pip install -r $Requirements
if ($LASTEXITCODE -ne 0) {
    Write-Host "Backend package installation failed." -ForegroundColor Red
    exit $LASTEXITCODE
}

if (-not (Test-Path $DistDir)) {
    $Npm = Get-Command npm -ErrorAction SilentlyContinue
    if ($Npm) {
        Write-Host "Frontend build is missing. Building frontend..." -ForegroundColor Cyan
        Set-Location $FrontendDir
        npm run build
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Frontend build failed. Ask the developer to build frontend\dist before copying this folder." -ForegroundColor Red
            exit $LASTEXITCODE
        }
    } else {
        Write-Host "Frontend build is missing and npm was not found." -ForegroundColor Yellow
        Write-Host "Ask the developer to build frontend\dist before copying this folder."
        exit 1
    }
}

Write-Host ""
Write-Host "Setup complete. Double-click Start Truck Insights.bat." -ForegroundColor Green
