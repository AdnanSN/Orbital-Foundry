# Starts Orbital Foundry when you log in (docs/OPERATIONS.md): the station under its supervisor
# and the UI, each in a minimized window you can open or close, and ComfyUI for the GPU lane.
# Anything already running is left alone. A shortcut in the Startup folder runs it at log-on
# (Settings -> Apps -> Startup turns it off). To run it by hand, use `npm run up` (scripts/up.ps1),
# which hands it to the Windows shell: what it starts belongs to whatever ran it, so started from a
# Claude Code chat's terminal, it would stop when the app shuts that chat down (D-070).
param([int]$DelaySeconds = 20)

$repo = Split-Path -Parent $PSScriptRoot
# Each run is noted in data/logs/autostart.log, so a log-on start can be checked afterwards.
$log = Join-Path $repo 'data\logs\autostart.log'
New-Item -ItemType Directory -Force -Path (Split-Path $log) | Out-Null
Start-Transcript -Path $log -Append | Out-Null
# Give the network and the GPU driver a moment after log-on.
if ($DelaySeconds -gt 0) { Start-Sleep -Seconds $DelaySeconds }

function Test-NodeRunning([string]$pattern) {
  $hit = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
    Where-Object { $_.CommandLine -match $pattern }
  return [bool]$hit
}

if (-not (Test-NodeRunning 'supervise\.mjs')) {
  Start-Process cmd.exe -ArgumentList '/k', 'title Orbital Foundry station && npm run station' `
    -WorkingDirectory $repo -WindowStyle Minimized
  "station: started"
} else { "station: already running" }

if (-not (Test-NodeRunning 'vite')) {
  Start-Process cmd.exe -ArgumentList '/k', 'title Orbital Foundry client && npm run client' `
    -WorkingDirectory $repo -WindowStyle Minimized
  "client: started"
} else { "client: already running" }

# ComfyUI lives outside the repo (infra/gpu/README.md); its own script skips a running copy.
$comfy = if ($env:ORBITAL_COMFYUI_START) { $env:ORBITAL_COMFYUI_START } else { 'C:\ComfyUI\start-comfyui.ps1' }
if (Test-Path $comfy) { & $comfy } else { "ComfyUI: no start script at $comfy" }
Stop-Transcript | Out-Null
