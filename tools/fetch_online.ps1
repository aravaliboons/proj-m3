# Wait for online renders, download each video into 06_Upload\<class>\<subject>\<language> as "<id> - <title>.mp4", then delete everything from GitHub.
# Usage: powershell -File tools\fetch_online.ps1 <runId>=<videoId> [<runId>=<videoId> ...]
$ErrorActionPreference = 'Continue'
$env:PYTHONIOENCODING = "utf-8"
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$repo = 'aravaliboons/proj-m3'
$out = 'F:\CollegeLancer-Vids\06_Upload\_incoming'   # make_upload.py moves each file on and empties this
New-Item -ItemType Directory -Force $out | Out-Null
foreach ($pair in $args) {
  $runId, $vid = $pair -split '='
  & $gh run watch $runId --repo $repo --exit-status --interval 20 *> $null
  $info = & $gh run view $runId --repo $repo --json conclusion,createdAt,updatedAt | ConvertFrom-Json
  $mins = (([datetime]$info.updatedAt) - ([datetime]$info.createdAt)).TotalMinutes
  if ($info.conclusion -ne 'success') {
    # a failed cleanup step leaves the joined video intact: accept the run if its video artifact exists
    $names = & $gh api "repos/$repo/actions/runs/$runId/artifacts" --jq '.artifacts[].name'
    if (-not ($names -contains "video-$vid")) { "FAILED $vid (run $runId): $($info.conclusion)"; continue }
    "NOTE $vid (run $runId): run $($info.conclusion) but the video artifact exists; fetching it"
  }
  $tmp = "$out\_dl_$vid"
  New-Item -ItemType Directory -Force $tmp | Out-Null
  & $gh run download $runId --repo $repo -n "video-$vid" -D $tmp
  if (Test-Path "$tmp\$vid.mp4") {
    Move-Item "$tmp\$vid.mp4" "$out\$vid.mp4" -Force
    Remove-Item $tmp -Recurse -Force
    $arts = (& $gh api "repos/$repo/actions/runs/$runId/artifacts" | ConvertFrom-Json).artifacts
    foreach ($a in $arts) { & $gh api -X DELETE "repos/$repo/actions/artifacts/$($a.id)" }
    "OK $vid  render {0:N1} min  (deleted from GitHub)" -f $mins
    & python -I -X utf8 "$PSScriptRoot\make_upload.py" $vid
  } else { "DOWNLOAD FAILED $vid" }
}
