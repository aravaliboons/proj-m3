# Compress already-rendered videos online (GitHub Actions) and download the small copies into 07_Compressed.
# Usage: powershell -File tools\compress_online.ps1 [-Height 720] C12-01-01 C12-01-02 ...
# Steps: put the source videos (06_Upload\<id> - <title>.mp4, hard-linked as <id>.mp4) in a temporary release, run compress.yml, wait,
# download each small copy as "<id> - <title>.mp4" (same name as in 06_Upload), then delete the artifacts.
# The workflow deletes the temporary release itself; this script deletes it again in case the run failed.
$Height = ''
$Ids = @()
for ($i = 0; $i -lt $args.Count; $i++) {
  if ($args[$i] -eq '-Height') { $Height = $args[$i + 1]; $i++ } else { $Ids += $args[$i] }
}
if ($Ids.Count -eq 0) { "Usage: compress_online.ps1 [-Height 720] <videoId> ..."; exit 1 }
$ErrorActionPreference = 'Continue'
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$repo = 'aravaliboons/proj-m3'
$up = 'F:\CollegeLancer-Vids\06_Upload'
$src = "$up\_incoming\_src"
$out = 'F:\CollegeLancer-Vids\07_Compressed'
New-Item -ItemType Directory -Force $out, $src | Out-Null
# Videos live in <class>\<subject>\<language> folders in both 06_Upload and 07_Compressed:
# class and subject from the ID (C12- -> 'Class 12\Chemistry', P11- -> 'Class 11\Physics', M12- -> 'Class 12\Maths',
# anything without a class such as GS- -> 'General Science'), language Hindi, or English for <id>-EN.
$subjects = @{ 'C' = 'Chemistry'; 'P' = 'Physics'; 'M' = 'Maths'; 'B' = 'Biology' }
$langDirs = @{ 'EN' = 'English'; 'ES' = 'Spanish'; 'BN' = 'Bengali'; 'MR' = 'Marathi'; 'TE' = 'Telugu'; 'GU' = 'Gujarati'; 'TA' = 'Tamil' }
function Get-LangDir($id) {
  $l = ($id -split '-')[-1]; $lang = if ($langDirs.ContainsKey($l)) { $langDirs[$l] } else { 'Hindi' }
  $cls = if ($id -match '^([A-Z]+)(11|12)-') {
    $s = if ($subjects.ContainsKey($Matches[1])) { $subjects[$Matches[1]] } else { $Matches[1] }
    Join-Path "Class $($Matches[2])" $s
  } else { 'General Science' }
  $p = Join-Path $cls $lang
  if ($id -match '-S\d\d(-|$)') { $p = Join-Path 'Shorts' $p }   # Shorts get their own top folder (user, 2026-12-18)
  $p
}
function Get-UpFile($id) { $d = Get-LangDir $id; Get-ChildItem (Join-Path $up $d) -Filter "$id - *.mp4" | Select-Object -First 1 }

# The workflow expects <id>.mp4: hard-link each 06_Upload file under that name (no extra disk space).
foreach ($id in $Ids) {
  $f = Get-UpFile $id
  if (-not $f) { "NO 06_Upload FILE FOR $id"; exit 1 }
  if (-not (Test-Path "$src\$id.mp4")) { New-Item -ItemType HardLink -Path "$src\$id.mp4" -Target $f.FullName | Out-Null }
}
$files = @($Ids | ForEach-Object { "$src\$_.mp4" })  # always an array, so @files passes whole paths
$tag = "tmp-src-$PID-" + (Get-Random -Maximum 100000)
& $gh release create $tag --repo $repo --title tmp --notes tmp --prerelease
if ($LASTEXITCODE -ne 0) { "RELEASE CREATE FAILED"; exit 1 }
& $gh release upload $tag --repo $repo @files --clobber
if ($LASTEXITCODE -ne 0) { "RELEASE UPLOAD FAILED"; & $gh release delete $tag --repo $repo --yes --cleanup-tag; exit 1 }
& $gh workflow run compress.yml --repo $repo -f "ids=$($Ids -join ' ')" -f "height=$Height" -f "tag=$tag"
$env:CTAG = "Compress $tag"
$runId = $null
for ($i = 0; $i -lt 20 -and -not $runId; $i++) {
  Start-Sleep 6
  $runId = & $gh run list --repo $repo --workflow compress.yml --limit 10 --json databaseId,displayTitle --jq '.[] | select(.displayTitle == $ENV.CTAG) | .databaseId'
}
if (-not $runId) { "RUN NOT FOUND"; & $gh release delete $tag --repo $repo --yes --cleanup-tag; exit 1 }
& $gh run watch $runId --repo $repo --interval 20 *> $null
& $gh release delete $tag --repo $repo --yes --cleanup-tag *> $null
Remove-Item $src -Recurse -Force   # removes only the links; the 06_Upload files stay

foreach ($id in $Ids) {
  $tmp = "$out\_dl_$id"
  New-Item -ItemType Directory -Force $tmp | Out-Null
  & $gh run download $runId --repo $repo -n "small-$id" -D $tmp *> $null
  $name = (Get-UpFile $id).Name
  if (-not $name) { $name = "$id.mp4" }
  $dir = Join-Path $out (Get-LangDir $id)
  New-Item -ItemType Directory -Force $dir | Out-Null
  if (Test-Path "$tmp\$id.mp4") {
    Move-Item "$tmp\$id.mp4" "$dir\$name" -Force
    "OK $id  {0:N2} MB  -> $dir\$name" -f ((Get-Item "$dir\$name").Length / 1MB)
  } else { "FAILED $id" }
  Remove-Item $tmp -Recurse -Force
}
$arts = (& $gh api "repos/$repo/actions/runs/$runId/artifacts" | ConvertFrom-Json).artifacts
foreach ($a in $arts) { & $gh api -X DELETE "repos/$repo/actions/artifacts/$($a.id)" *> $null }
"run $runId done; artifacts and temporary release deleted from GitHub"
