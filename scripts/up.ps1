# Starts the studio through the Windows shell, so it keeps running after the terminal or Claude Code
# chat that asked for it has gone (docs/OPERATIONS.md, D-070).
#   npm run up               starts whatever of the station, the UI and ComfyUI isn't running
#   npm run station:restart  restarts only the station server, to load new server code; its
#                            supervisor stays up and starts the fresh one
# Why the shell: a process belongs to the process group (Windows job) of whatever started it, and
# when the desktop app shuts down an idle Claude Code chat, everything its terminal started goes
# with it. Explorer, handed a shortcut, runs scripts/autostart.ps1 the way a log-on does.
param([switch]$Restart)

$repo = Split-Path -Parent $PSScriptRoot
$port = if ($env:ORBITAL_PORT) { $env:ORBITAL_PORT } else { '8787' }
$health = "http://127.0.0.1:$port/api/health"

$supervisor = $null
if ($Restart) {
  $supervisor = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
    Where-Object { $_.CommandLine -match 'supervise\.mjs' } | Select-Object -First 1
}

if ($supervisor) {
  # The supervisor's child is the server (through npm); ending that tree makes it start a fresh one.
  Get-CimInstance Win32_Process -Filter "ParentProcessId = $($supervisor.ProcessId)" |
    ForEach-Object { taskkill /pid $_.ProcessId /T /F | Out-Null }
  "station: server stopped; its supervisor starts a fresh one"
} else {
  if ($Restart) { "station: no supervisor running, so starting everything" }
  $lnk = Join-Path $repo 'data\run\start-now.lnk'
  New-Item -ItemType Directory -Force -Path (Split-Path $lnk) | Out-Null
  $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
  $shortcut.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
  $shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$repo\scripts\autostart.ps1`" -DelaySeconds 0"
  $shortcut.WorkingDirectory = $repo
  $shortcut.WindowStyle = 7
  $shortcut.Save()
  & explorer.exe $lnk
  "handed to the Windows shell (its log: data\logs\autostart.log)"
}

$deadline = (Get-Date).AddSeconds(90)
$ok = $false
do {
  Start-Sleep -Seconds 3
  try { $ok = (Invoke-WebRequest $health -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200 } catch { $ok = $false }
} while (-not $ok -and (Get-Date) -lt $deadline)
if (-not $ok) { "station: not answering after 90 s; see data\logs\station-*.log"; exit 1 }
"station: answering on $health; the UI is http://localhost:5173"
exit 0
