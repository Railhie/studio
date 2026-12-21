# run_all.ps1 — One-command automated pipeline for C:\Users\STUDENT\studio
# 1. Generates AI voices (hook + all scenes) from output\project.json
# 2. Runs auto_flow.py full (Text-to-Image -> Auto-Download -> Frame-to-Video)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "=== STEP 1: Checking project.json ===" -ForegroundColor Cyan
if (!(Test-Path ".\output\project.json")) {
    Write-Host "[ERROR] output\project.json not found. Run 'npm.cmd run dev', pick a Niche & Story, and click 'Generate All' first." -ForegroundColor Red
    exit 1
}

Write-Host "=== STEP 2: Generating AI Voices for Hook + All Scenes ===" -ForegroundColor Cyan
python .\generate_voices.py

Write-Host "=== STEP 3: Running Google Flow Automation (Image -> Download -> Video) ===" -ForegroundColor Cyan
Write-Host "Make sure all other Chrome windows are closed before pressing Enter." -ForegroundColor Yellow
python .\auto_flow.py full
