# Stopper fabrikken og frigør hukommelsen (gpt-oss i Ollama bruger alene ca. 14 GB).
# Brug: dobbeltklik "Stop fabrikken.cmd" i repoets rod.
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "Stopper runner og app (vinduerne 'Fabrik: runner' og 'Fabrik: app') ..."
foreach ($port in 8787, 5173) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue }
}
Write-Host "Stopper proxy og n8n ..."
docker compose -f factory/sandbox/docker-compose.yml stop egress-proxy *> $null
docker stop n8n *> $null
Write-Host "Frigør Ollamas hukommelse ..."
try { Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body '{"model":"gpt-oss:20b","keep_alive":0}' -ContentType "application/json" -TimeoutSec 10 | Out-Null } catch {}
Write-Host ""
Write-Host "Fabrikken er stoppet. Alt arbejde ligger på GitHub." -ForegroundColor Green
Read-Host "Tryk Enter for at lukke"
