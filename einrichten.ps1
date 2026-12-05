# Global 1940 – einmalige Einrichtung auf tonisteiner.com (Subdomäne global-1940.tonisteiner.com)
# Aufruf in PowerShell im Ordner dieser Datei:
#   powershell -ExecutionPolicy Bypass -File .\einrichten.ps1
#
# Was passiert:
#  1. Verbindung zum Server prüfen (SSH-Alias "tonisteiner" – wie bei Die Erben).
#  2. Ordner /opt/apps/global-1940 anlegen, Dateien hochladen, Container "global-1940" bauen und starten.
#  3. Caddy-Eintrag für global-1940.tonisteiner.com ergänzen (mit Sicherung, bei Fehler zurück) – HTTPS kommt automatisch.
#  4. Seite prüfen.
#  5. Optional: Deploy-Schlüssel für GitHub (darf NUR das Spiel aktualisieren) – NACH IHRER BESTÄTIGUNG.
#  6. Die beiden Werte für GitHub (DEPLOY_KEY, KNOWN_HOSTS) nacheinander in die Zwischenablage.
# Die Erben 1980 wird dabei nicht verändert.

$ErrorActionPreference = 'Stop'
$Here   = Split-Path -Parent $MyInvocation.MyCommand.Path
$Domain = 'global-1940.tonisteiner.com'
$HostAlias = 'tonisteiner'
$Ip     = '194.164.203.140'
$App    = '/opt/apps/global-1940'
$Key    = Join-Path $env:USERPROFILE '.ssh\global-1940-deploy'
function Step($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Check($what) { if ($LASTEXITCODE -ne 0) { Write-Host "FEHLER bei: $what (Code $LASTEXITCODE). Bitte Bildschirmfoto an Claude schicken." -ForegroundColor Red; Read-Host 'Enter'; exit 1 } }

Step '1. Verbindung zum Server prüfen'
ssh -o BatchMode=yes $HostAlias 'whoami && docker network ls --format "{{.Name}}" | grep -x web'
Check 'Verbindung / Docker-Netz web'

Step '2. Dateien hochladen und Container starten'
ssh $HostAlias "mkdir -p $App/site"
Check 'Ordner anlegen'
scp "$Here\Dockerfile" "$Here\compose.yml" "$Here\deploy\caddy-add.sh" "$Here\deploy\server-deploy.sh" "${HostAlias}:$App/"
Check 'Dateien hochladen'
scp -r "$Here\site" "${HostAlias}:$App/"
Check 'Spiel hochladen'
ssh $HostAlias "cd $App && sed -i 's/\r$//' caddy-add.sh server-deploy.sh && chmod 755 caddy-add.sh server-deploy.sh && docker compose up -d --build && docker compose ps"
Check 'Container bauen und starten'

Step '3. Caddy (HTTPS) für global-1940.tonisteiner.com'
ssh $HostAlias "bash $App/caddy-add.sh $Domain"
Check 'Caddy-Eintrag'

Step '4. Prüfen'
Write-Host 'Erst-Passwort für den Admin "thomas" (nur beim allerersten Start vorhanden):' -ForegroundColor Yellow
ssh $HostAlias "docker exec global-1940 cat /data/admin-erstpasswort.txt 2>/dev/null || echo '(schon geändert – kein Erst-Passwort mehr vorhanden)'" 
Start-Sleep -Seconds 8
curl.exe -sI "https://$Domain" | Select-Object -First 5
Write-Host "`nDas Spiel liegt jetzt unter https://$Domain" -ForegroundColor Green

Step '5. Automatischer Deploy über GitHub (optional)'
$go = Read-Host 'Deploy-Schlüssel für GitHub einrichten? Nur sinnvoll, wenn das Repository global-1940-strategiespiel auf GitHub existiert. (j/n)'
if ($go -notmatch '^[jJyY]') { Write-Host 'Übersprungen. Später einfach dieses Skript erneut ausführen.'; Read-Host 'Enter zum Beenden'; exit 0 }
if (-not (Test-Path $Key)) {
  if ($PSVersionTable.PSVersion.Major -ge 7) { ssh-keygen -t ed25519 -N '' -C 'global-1940-deploy' -f $Key | Out-Null }
  else { ssh-keygen -t ed25519 -N '""' -C 'global-1940-deploy' -f $Key | Out-Null }
  Write-Host "Erstellt: $Key"
} else { Write-Host "Vorhanden: $Key" }
$Pub  = (Get-Content "$Key.pub" -Raw).Trim()
$Line = "command=`"$App/server-deploy.sh`",no-port-forwarding,no-X11-forwarding,no-agent-forwarding,no-pty $Pub"
Write-Host 'Folgende Zeile wird in ~/.ssh/authorized_keys des Benutzers thomas ergänzt:' -ForegroundColor Yellow
Write-Host $Line
Write-Host 'Der Schlüssel kann damit NUR Global 1940 aktualisieren – sonst nichts. Ihr eigener Zugang und der Die-Erben-Schlüssel bleiben unverändert.'
$ok = Read-Host 'Eintragen? (j/n)'
if ($ok -notmatch '^[jJyY]') { Write-Host 'Abgebrochen – am Server wurde nichts eingetragen.'; Read-Host 'Enter'; exit 0 }
$tmp = Join-Path $env:TEMP 'global-1940-authkey.txt'
[IO.File]::WriteAllText($tmp, "$Line`n")
scp $tmp "${HostAlias}:/tmp/global-1940-authkey.txt"
Remove-Item $tmp
ssh $HostAlias "grep -q 'global-1940-deploy' ~/.ssh/authorized_keys && echo 'Schlüssel war schon eingetragen.' || (cat /tmp/global-1940-authkey.txt >> ~/.ssh/authorized_keys && echo 'Schlüssel eingetragen.'); rm -f /tmp/global-1940-authkey.txt"
Check 'Schlüssel eintragen'

Write-Host 'Test-Deploy mit dem neuen Schlüssel …'
Push-Location $Here
$keyQ = '"' + $Key + '"'
cmd /c "tar -czf - site Dockerfile compose.yml | ssh -i $keyQ -o IdentitiesOnly=yes -o BatchMode=yes thomas@$Ip"
$rc = $LASTEXITCODE
Pop-Location
if ($rc -ne 0) { Write-Host "Test-Deploy fehlgeschlagen (Code $rc). Bitte Bildschirmfoto an Claude schicken." -ForegroundColor Red; Read-Host 'Enter'; exit 1 }
Write-Host 'Test-Deploy erfolgreich.' -ForegroundColor Green

Step '6. Werte für GitHub (Repository global-1940-strategiespiel > Settings > Secrets and variables > Actions > New repository secret)'
Set-Clipboard -Value (Get-Content $Key -Raw)
Write-Host 'In der Zwischenablage: DEPLOY_KEY (privater Deploy-Schlüssel).' -ForegroundColor Yellow
Write-Host 'In GitHub: Name = DEPLOY_KEY, Wert = mit Strg+V einfügen, speichern.'
Read-Host 'Danach Enter drücken'
$kh = (Select-String -Path (Join-Path $env:USERPROFILE '.ssh\known_hosts') -Pattern "^$([regex]::Escape($Ip)) ssh-ed25519").Line | Select-Object -First 1
if (-not $kh) { $kh = (cmd /c "ssh-keyscan -t ed25519 $Ip 2>nul") -join "`n" }
Set-Clipboard -Value $kh
Write-Host 'In der Zwischenablage: KNOWN_HOSTS (Fingerabdruck des Servers).' -ForegroundColor Yellow
Write-Host 'In GitHub: Name = KNOWN_HOSTS, Wert = mit Strg+V einfügen, speichern.'
Read-Host 'Danach Enter drücken'
Set-Clipboard -Value ' '
Write-Host "`nFertig. Ab jetzt aktualisiert jeder Push auf main die Seite https://$Domain automatisch." -ForegroundColor Green
Read-Host 'Enter zum Beenden'
