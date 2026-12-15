# Builds the web version of Đom Đóm (Web Mobile, release) from the command line.
# Output: D:\game\cocos\DomDom\build\web-mobile  -> put online with tools\deploy-cloudflare.ps1 (Cloudflare Pages).
#
#   powershell -ExecutionPolicy Bypass -File D:\game\tools\build-domdom.ps1
#
# Close Cocos Creator first: the command-line build cannot run while the editor has the project open.
# Settings: tools\domdom-build.json (md5Cache = file names change with their content, so phones never keep an
# old copy after an update).
# -Project <folder>: build another copy of the project (e.g. a git worktree); its output goes to <folder>\build.
param([string]$Project = (Join-Path $PSScriptRoot '..\cocos\DomDom'))

$ErrorActionPreference = 'Stop'
$creator = 'D:\ProgramData\cocos\editors\Creator\3.8.8\CocosCreator.exe'
$project = (Resolve-Path $Project).Path
$config  = Join-Path $PSScriptRoot 'domdom-build.json'
$log     = Join-Path $env:TEMP ('domdom-build-' + (Split-Path (Split-Path (Split-Path $project -Parent) -Parent) -Leaf) + '.log')
$out     = Join-Path $project 'build\web-mobile'

if (Get-Process CocosCreator -ErrorAction SilentlyContinue) {
    Write-Host 'Cocos Creator dang mo. Hay dong editor roi chay lai.' -ForegroundColor Yellow
    exit 1
}

Write-Host 'Dang build Dom Dom (Web Mobile)...'
$p = Start-Process -FilePath $creator -ArgumentList '--project', $project, '--build', "configPath=$config" `
    -RedirectStandardOutput $log -PassThru -Wait -NoNewWindow

# Cocos returns 36 when the build succeeded.
if ($p.ExitCode -ne 36 -or -not (Test-Path (Join-Path $out 'index.html'))) {
    Write-Host "Build loi (ma $($p.ExitCode)). Xem log: $log" -ForegroundColor Red
    exit 1
}

# Finishing touches for the web server (files come from build-templates\web-mobile):
#  - MD5 Cache also renames these to name.<hash>.ext; they need their fixed names (Netlify looks for _headers, the
#    store listing links privacy.html, a service worker must keep one address), so give them back and fix index.html.
$index = Join-Path $out 'index.html'
foreach ($n in @(@('sw', '.js'), @('privacy', '.html'), @('_headers', ''))) {
    $base = $n[0]; $ext = $n[1]
    $f = Get-ChildItem $out -File | Where-Object { $_.Name -match ('^' + [regex]::Escape($base) + '\.[0-9a-f]{5}' + [regex]::Escape($ext) + '$') } | Select-Object -First 1
    if (-not $f) { continue }
    $fixed = $base + $ext
    Move-Item $f.FullName (Join-Path $out $fixed) -Force
    $html = [IO.File]::ReadAllText($index)
    if ($html.Contains($f.Name)) { [IO.File]::WriteAllText($index, $html.Replace($f.Name, $fixed), (New-Object Text.UTF8Encoding $false)) }
}
#  - .well-known\assetlinks.json (ties the CH Play app to this site): copied here, as Cocos may skip dot-folders.
$wk = Join-Path $project 'build-templates\web-mobile\.well-known'
if (Test-Path $wk) { Copy-Item $wk (Join-Path $out '.well-known') -Recurse -Force }
#  - sw.js: a cache name unique to this build (players' phones drop the old version's cache) and the list of every
#    file to keep for offline play (not the Android APK in app\: players of the web game must not download it).
$stamp = Get-Date -Format 'yyyyMMddHHmmss'
$sw = Join-Path $out 'sw.js'
if (Test-Path $sw) {
    $files = @("'./'") + (Get-ChildItem $out -Recurse -File |
        Where-Object { $_.Name -notin @('sw.js', '_headers') -and $_.Extension -ne '.apk' } |
        ForEach-Object { "'" + $_.FullName.Substring($out.Length + 1).Replace('\', '/') + "'" })
    $t = [IO.File]::ReadAllText($sw) -replace '__BUILD__', $stamp
    $t = $t.Replace("['index.html' /*__FILES__*/]", '[' + ($files -join ', ') + ']')
    [IO.File]::WriteAllText($sw, $t, (New-Object Text.UTF8Encoding $false))
}
#  - _headers: one "keep for a year" rule per file of the top folder and src\ whose name has a content hash.
$headers = Join-Path $out '_headers'
if (Test-Path $headers) {
    $rules = New-Object Text.StringBuilder
    [void]$rules.AppendLine("`n# hashed files of this build ($stamp)")
    $hashed = @(Get-ChildItem $out -File) + @(Get-ChildItem (Join-Path $out 'src') -File) |
        Where-Object { $_.Name -match '\.[0-9a-f]{5}\.(js|json|css|webmanifest)$' }
    foreach ($f in $hashed) {
        $rel = '/' + $f.FullName.Substring($out.Length + 1).Replace('\', '/')
        [void]$rules.AppendLine($rel)
        if ($f.Extension -eq '.webmanifest') { [void]$rules.AppendLine('  Content-Type: application/manifest+json') }
        [void]$rules.AppendLine('  Cache-Control: public, max-age=31536000, immutable')
    }
    [IO.File]::AppendAllText($headers, $rules.ToString(), (New-Object Text.UTF8Encoding $false))
}

$size = (Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum / 1MB
Write-Host ("Build xong: {0}  ({1:N1} MB)" -f $out, $size) -ForegroundColor Green
Write-Host 'Dua len Cloudflare: powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1'
