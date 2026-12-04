# Global 1940 – Ersteinrichtung auf dem Server tonisteiner.com (Subdomain global-1940.tonisteiner.com)
# Aufruf: Rechtsklick auf deploy.ps1 > "Mit PowerShell ausführen"
#   oder in PowerShell im Ordner dieser Datei:  powershell -ExecutionPolicy Bypass -File .\deploy.ps1
# Nutzt denselben SSH-Zugang "tonisteiner" wie Die Erben 1980. Später läuft der Deploy automatisch per Git-Push.

$ErrorActionPreference = 'Stop'
$Domain    = 'global-1940.tonisteiner.com'
$HostAlias = 'tonisteiner'
$Remote    = '/opt/apps/global-1940'
$Here      = Split-Path -Parent $MyInvocation.MyCommand.Path
function Step($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }

Step 'Schritt 1: Verbindung zum Server prüfen'
ssh -o BatchMode=yes $HostAlias 'whoami && docker network ls --format "{{.Name}}" | grep -x web'
if ($LASTEXITCODE -ne 0) { Write-Host 'Keine Verbindung oder Docker-Netz "web" fehlt. Der Zugang "tonisteiner" aus Die Erben 1980 muss funktionieren.' -ForegroundColor Red; Read-Host 'Enter'; exit 1 }

Step 'Schritt 2: Dateien auf den Server kopieren'
ssh $HostAlias "mkdir -p $Remote"
scp "$Here\index.html" "$Here\Caddyfile" "$Here\Dockerfile" "$Here\compose.yml" "$Here\deploy\caddy-add.sh" "$Here\deploy\server-deploy.sh" "${HostAlias}:$Remote/"
ssh $HostAlias "sed -i 's/\r$//' $Remote/caddy-add.sh $Remote/server-deploy.sh $Remote/Caddyfile $Remote/compose.yml $Remote/Dockerfile && chmod 755 $Remote/server-deploy.sh"

Step 'Schritt 3: Container bauen und starten'
ssh $HostAlias "cd $Remote && docker compose up -d --build && docker compose ps"

Step 'Schritt 4: Subdomain im zentralen Caddy eintragen (HTTPS, nur beim ersten Mal)'
ssh $HostAlias "bash $Remote/caddy-add.sh $Domain"

Step 'Schritt 5: Prüfen'
Write-Host "DNS-Eintrag für $Domain :"
Resolve-DnsName $Domain -Type A -ErrorAction SilentlyContinue | Select-Object Name, IPAddress
Write-Host "`nHTTPS-Test (klappt erst, wenn der DNS-Eintrag auf 194.164.203.140 zeigt):"
curl.exe -sI "https://$Domain" | Select-Object -First 5
Write-Host "`nFertig. Das Spiel liegt unter https://$Domain" -ForegroundColor Green
Write-Host 'Für automatische Updates bei jedem Git-Push danach einmal setup-autodeploy.ps1 ausführen.'
Read-Host 'Enter zum Beenden'
