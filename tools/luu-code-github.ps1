# Saves every change in D:\game as a commit and pushes it to GitHub (origin/main).
#
#   Double-click D:\game\LUU-CODE-LEN-GITHUB.cmd       (asks for a short description)
#   powershell -ExecutionPolicy Bypass -File D:\game\tools\luu-code-github.ps1 -Message "..."
#
# Finds git even in a window opened before Git was installed. Files listed in .gitignore (builds, downloads,
# backups, keystores...) are never sent.

param([string]$Message = '')

$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) { $git = 'C:\Program Files\Git\cmd\git.exe' }
if (-not (Test-Path $git)) { Write-Host 'Chua cai Git tren may nay.' -ForegroundColor Red; exit 1 }
Set-Location (Split-Path $PSScriptRoot -Parent)

$changes = & $git status --porcelain
if ($changes) {
    Write-Host 'File da thay doi:'
    & $git status --short
    Write-Host ''
    if (-not $Message.Trim()) { $Message = Read-Host 'Mo ta ngan dieu ban vua sua (Enter = "Cap nhat game")' }
    if (-not $Message.Trim()) { $Message = 'Cap nhat game' }
    & $git add -A
    & $git commit -q -m $Message
    if ($LASTEXITCODE -ne 0) { Write-Host 'Commit khong thanh cong.' -ForegroundColor Red; exit 1 }
} else {
    Write-Host 'Khong co file nao thay doi.'
}

$ahead = & $git rev-list --count '@{u}..HEAD' 2>$null
if ($ahead -eq '0') { Write-Host 'GitHub da co ban moi nhat.' -ForegroundColor Green; exit 0 }
Write-Host 'Dang day len GitHub...'
& $git push -q
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Day len GitHub khong thanh cong. Neu bao loi dang nhap, chay:' -ForegroundColor Red
    Write-Host '  D:\game\tools\gh\bin\gh.exe auth login --web'
    exit 1
}
$url = (& $git remote get-url origin) -replace '\.git$', ''
Write-Host "Xong. Code da len $url" -ForegroundColor Green
