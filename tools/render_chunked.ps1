# Render a video in pieces with cool-down breaks, then join the pieces.
# Usage (from the studio folder):
#   powershell -File tools\render_chunked.ps1 -VideoId C12-01-01 -Comp Long
# Options: -WorkMin 30 (minutes of rendering per piece), -BreakMin 5 (cool-down between pieces)
# Safe to stop and re-run: finished pieces are kept and skipped.
param(
  [Parameter(Mandatory)] [string]$VideoId,
  [string]$Comp = 'Long',
  [double]$WorkMin = 30,
  [double]$BreakMin = 5,
  [double]$FramesPerMin = 75,   # measured on this laptop (C12-00-01: 9895 frames in 131 min)
  [string]$OutDir = 'F:\CollegeLancer-Vids\06_Upload\_incoming'
)
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
Set-Location (Split-Path $PSScriptRoot -Parent)

# Total frames: same rule as layout() in src/Video.tsx
$t = Get-Content "public\videos\$VideoId\timeline.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$total = 0
foreach ($s in $t.scenes) {
  foreach ($l in $s.lines) { $total += [math]::Ceiling(([double]$l.seconds + 0.35) * 30) }
  $total += [math]::Ceiling(0.4 * 30)
}
$chunk = [int]($WorkMin * $FramesPerMin)
$n = [math]::Ceiling($total / $chunk)
$work = "$OutDir\_parts\$VideoId"
New-Item -ItemType Directory -Force $work | Out-Null
$props = '--props={\"videoId\":\"' + $VideoId + '\"}'   # backslashes keep the quotes for npx on Windows PowerShell
"$VideoId : $total frames, $n pieces of $chunk frames, $BreakMin min break between pieces"

$start = Get-Date
for ($i = 0; $i -lt $n; $i++) {
  $a = $i * $chunk; $b = [math]::Min($total, $a + $chunk) - 1
  $part = "$work\part{0:D2}.mp4" -f $i
  if (Test-Path $part) { "piece $($i+1)/$n already done"; continue }
  $p0 = Get-Date
  npx remotion render $Comp "$work\tmp.mp4" $props "--frames=$a-$b" --muted --log=error
  if ($LASTEXITCODE -ne 0) { throw "render failed on piece $($i+1)" }
  Move-Item "$work\tmp.mp4" $part
  "piece $($i+1)/$n done (frames $a-$b) in {0:N1} min  [{1:HH:mm}]" -f ((Get-Date) - $p0).TotalMinutes, (Get-Date)
  if ($i -lt $n - 1) { "  cooling down $BreakMin min..."; Start-Sleep -Seconds ([int]($BreakMin * 60)) }
}

# Sound track in one go (fast: no frames are drawn)
if (-not (Test-Path "$work\audio.wav")) {
  npx remotion render $Comp "$work\audio.wav" $props --codec=wav --log=error
  if ($LASTEXITCODE -ne 0) { throw 'audio render failed' }
}

# Join the pieces and add the sound
$list = "$work\list.txt"
Get-ChildItem "$work\part*.mp4" | Sort-Object Name | ForEach-Object { "file '$($_.FullName -replace '\\','/')'" } | Set-Content -Encoding ascii $list
ffmpeg -y -v error -f concat -safe 0 -i $list -i "$work\audio.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$OutDir\$VideoId.mp4"
if ($LASTEXITCODE -ne 0) { throw 'joining failed' }
"DONE: $VideoId  total {0:N1} min" -f ((Get-Date) - $start).TotalMinutes
& python -I "$PSScriptRoot\make_upload.py" $VideoId   # -> 06_Upload\<class>\<subject>\<language>\<id> - <title>.mp4
