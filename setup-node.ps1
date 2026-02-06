<#
PowerShell helper: setup-node.ps1
- Checks for Node.js (node & npm)
- If missing and winget is available, attempts to install OpenJS.NodeJS.LTS
- If winget is not available, opens Node.js download page
- After install, instructs user to restart PowerShell and optionally runs `npm install` in BACKEND

Usage (from project root):
  powershell -ExecutionPolicy Bypass -File .\scripts\setup-node.ps1
#>

function Test-Admin {
  $current = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  return $current.IsInRole([Security.Principal.WindowsBuiltinRole]::Administrator)
}

Write-Host "Checking for Node.js..." -ForegroundColor Cyan
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$npmCmd = Get-Command npm -ErrorAction SilentlyContinue

if ($nodeCmd -and $npmCmd) {
  Write-Host "Node is already installed:" -ForegroundColor Green
  node -v
  npm -v
  exit 0
}

$wingetCmd = Get-Command winget -ErrorAction SilentlyContinue

if ($wingetCmd) {
  Write-Host "winget detected." -ForegroundColor Cyan
  if (-not (Test-Admin)) {
    Write-Host "Administrator privileges are recommended for winget install." -ForegroundColor Yellow
    $resp = Read-Host "Run winget install as Administrator now? (Y/n)"
    if ($resp -eq 'n' -or $resp -eq 'N') {
      Write-Host "Skipping winget install. Opening Node.js download page instead..." -ForegroundColor Yellow
      Start-Process "https://nodejs.org/en/download/"
      exit 0
    }
    # Relaunch as admin
    $ps = "powershell -NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    exit 0
  }

  Write-Host "Installing Node.js (LTS) via winget..." -ForegroundColor Cyan
  try {
    winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    Write-Host "winget command finished. Please restart PowerShell and re-run this script to proceed with backend install." -ForegroundColor Green
    exit 0
  } catch {
    Write-Host "winget install failed: $_" -ForegroundColor Red
    Write-Host "Opening Node.js download page instead..." -ForegroundColor Yellow
    Start-Process "https://nodejs.org/en/download/"
    exit 1
  }
} else {
  Write-Host "winget not found. Opening Node.js download page in your browser..." -ForegroundColor Yellow
  Start-Process "https://nodejs.org/en/download/"
  Write-Host "After installing Node.js, restart PowerShell and run this script again to install backend dependencies." -ForegroundColor Cyan
  exit 0
}
