# Starter hele fabrikken med ét klik og tjekker, at alt kører.
# Brug: dobbeltklik "Start fabrikken.cmd" i repoets rod (eller kør denne fil i PowerShell).
#   -UdenBrowser   åbn ikke fanerne til sidst
param([switch]$UdenBrowser)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$Host.UI.RawUI.WindowTitle = "ARCnordic-fabrikken – start"

function Skriv-Trin($tekst) { Write-Host ""; Write-Host "==> $tekst" -ForegroundColor Cyan }
function Er-Oppe($url) {
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3 | Out-Null; return $true }
    catch { return [bool]($_.Exception.Response) }   # fx 401 fra runneren betyder også "oppe"
}
function Vent-Paa($navn, $url, $sekunder) {
    for ($i = 0; $i -lt $sekunder; $i++) { if (Er-Oppe $url) { return $true }; Start-Sleep 1 }
    Write-Host "   $navn svarer ikke på $url" -ForegroundColor Red; return $false
}

# 1. Docker
Skriv-Trin "Docker"
docker info *> $null
if ($LASTEXITCODE -ne 0) {
    $dd = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dd) { Write-Host "   Starter Docker Desktop ..."; Start-Process $dd }
    for ($i = 0; $i -lt 120; $i++) { docker info *> $null; if ($LASTEXITCODE -eq 0) { break }; Start-Sleep 1 }
}
docker info *> $null
if ($LASTEXITCODE -ne 0) { Write-Host "   Docker kører ikke. Start Docker Desktop og prøv igen." -ForegroundColor Red; Read-Host "Tryk Enter for at lukke"; exit 1 }
Write-Host "   ok"

# 2. Ollama (AI-trin og AI-review)
Skriv-Trin "Ollama"
if (-not (Er-Oppe "http://localhost:11434/api/tags")) {
    Write-Host "   Starter Ollama ..."
    Start-Process "ollama" -ArgumentList "serve" -WindowStyle Hidden
    Vent-Paa "Ollama" "http://localhost:11434/api/tags" 30 | Out-Null
}
Write-Host "   ok"

# 3. n8n
Skriv-Trin "n8n"
docker start n8n *> $null
Vent-Paa "n8n" "http://localhost:5678" 60 | Out-Null
Write-Host "   ok"

# 4. Lukket netværk + egress-proxy til agentens container
Skriv-Trin "Sandbox (lukket netværk + proxy)"
docker compose -f factory/sandbox/docker-compose.yml up -d egress-proxy *> $null
Write-Host "   ok"

# 5. Runner (eget vindue, så du kan se, hvad den laver)
Skriv-Trin "Runner"
if (-not (Er-Oppe "http://127.0.0.1:8787/health")) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command",
        "`$Host.UI.RawUI.WindowTitle='Fabrik: runner'; Set-Location '$root'; python factory/runner/runner.py"
    Vent-Paa "Runneren" "http://127.0.0.1:8787/health" 20 | Out-Null
}
Write-Host "   ok"

# 6. Appen (det fabrikken har bygget)
Skriv-Trin "Appen"
if (-not (Er-Oppe "http://localhost:5173")) {
    if (-not (Test-Path "$root\app\node_modules")) { Push-Location "$root\app"; npm install --silent; Pop-Location }
    Start-Process powershell -ArgumentList "-NoExit", "-Command",
        "`$Host.UI.RawUI.WindowTitle='Fabrik: app'; Set-Location '$root\app'; npm run dev -- --port 5173 --strictPort"
    Vent-Paa "Appen" "http://localhost:5173" 40 | Out-Null
}
Write-Host "   ok"

# Status
Skriv-Trin "Status"
$tjek = [ordered]@{
    "Ollama   http://localhost:11434" = "http://localhost:11434/api/tags"
    "n8n      http://localhost:5678"  = "http://localhost:5678"
    "Runner   http://127.0.0.1:8787"  = "http://127.0.0.1:8787/health"
    "App      http://localhost:5173"  = "http://localhost:5173"
}
$alt = $true
foreach ($k in $tjek.Keys) {
    if (Er-Oppe $tjek[$k]) { Write-Host "   [OK]   $k" -ForegroundColor Green }
    else { Write-Host "   [FEJL] $k" -ForegroundColor Red; $alt = $false }
}
$proxy = docker ps --filter "name=egress-proxy" --format "{{.Status}}"
if ($proxy) { Write-Host "   [OK]   Proxy    $proxy" -ForegroundColor Green } else { Write-Host "   [FEJL] Proxy kører ikke" -ForegroundColor Red; $alt = $false }

if (-not $UdenBrowser) {
    Start-Process "https://github.com/ZoniD/arcnordic-factory/issues"
    Start-Sleep -Milliseconds 600
    Start-Process "http://localhost:5678/home/workflows"
    Start-Sleep -Milliseconds 600
    Start-Process "http://localhost:5173"
}

Write-Host ""
if ($alt) { Write-Host "Fabrikken kører. Opret et issue med labelen Ideas for at starte en opgave." -ForegroundColor Green }
else { Write-Host "Noget kører ikke (se [FEJL] ovenfor). Se fejlfinding i guiden, del 6.3." -ForegroundColor Yellow }
Write-Host "Stop alt igen med 'Stop fabrikken.cmd'."
Read-Host "Tryk Enter for at lukke dette vindue (fabrikken kører videre)"
