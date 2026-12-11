# Puts the web build of Đom Đóm on Cloudflare Pages (project "domdom" -> https://domdom-5np.pages.dev).
# Uses Wrangler, Cloudflare's own command-line tool, installed in tools\cloudflare.
#
#   powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1           # build first, then this
#   powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1 -Login    # first time on a PC
#
# Or double-click D:\game\DUA-GAME-LEN-SERVER.cmd, which builds and then runs this.
# -Login opens your browser: sign in to Cloudflare and press "Allow" (only account and Pages permissions are asked).
# Each run publishes the current build\web-mobile as the new version; older versions stay listed in the dashboard
# (Workers & Pages -> domdom -> Deployments) and can be rolled back.

param(
    [string]$Project = 'domdom',
    [switch]$Login
)

$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot 'cloudflare'
$wr    = Join-Path $tools 'node_modules\.bin\wrangler.cmd'
$out   = 'D:\game\cocos\DomDom\build\web-mobile'
$env:WRANGLER_SEND_METRICS = 'false'           # no usage statistics sent to Cloudflare about this tool
$env:WRANGLER_HIDE_BANNER = 'true'

if (-not (Test-Path $wr)) {
    Write-Host 'Dang cai Wrangler (cong cu cua Cloudflare)...'
    npm install --prefix $tools --no-fund --no-audit wrangler@4
}
if (-not (Test-Path (Join-Path $out 'index.html'))) {
    Write-Host 'Chua co ban build. Chay tools\build-domdom.ps1 truoc.' -ForegroundColor Yellow
    exit 1
}

Push-Location $tools        # Wrangler keeps its cache (.wrangler) in the folder it runs from
try {
    if ($Login) {
        # only what publishing a Pages site needs (Wrangler's default asks for much more, billing included)
        & $wr login --scopes account:read user:read pages:write
        if ($LASTEXITCODE -ne 0) { Write-Host 'Dang nhap Cloudflare khong thanh cong.' -ForegroundColor Red; exit 1 }
    }

    $list = (& $wr pages project list 2>&1 | Out-String)
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Chua dang nhap Cloudflare tren may nay. Chay lai voi -Login:' -ForegroundColor Yellow
        Write-Host "  powershell -ExecutionPolicy Bypass -File $PSCommandPath -Login"
        exit 1
    }
    if ($list -notmatch ('(?m)\b' + [regex]::Escape($Project) + '\b')) {
        Write-Host "Tao du an $Project tren Cloudflare Pages..."
        # --force: create a classic Pages project (supports _headers and one-click Web Analytics). Without it,
        # Wrangler 4.17x hands the request to Cloudflare Workers, which fails here. Only needed when creating.
        & $wr pages project create $Project --production-branch main --force
        if ($LASTEXITCODE -ne 0) { exit 1 }
        $list = (& $wr pages project list 2>&1 | Out-String)
    }

    Write-Host "Dang dua game len Cloudflare Pages ($Project)..."
    & $wr pages deploy $out --project-name $Project --branch main
    if ($LASTEXITCODE -ne 0) { Write-Host 'Dua len khong thanh cong.' -ForegroundColor Red; exit 1 }
} finally {
    Pop-Location
}

$line = ($list -split "`n") | Where-Object { $_ -match ('\b' + [regex]::Escape($Project) + '\b') } | Select-Object -First 1
$domain = [regex]::Match([string]$line, '[a-z0-9-]+\.pages\.dev').Value
if ($domain) { Write-Host "Xong. Link game: https://$domain  (doi 1-2 phut neu chua thay ban moi)" -ForegroundColor Green }
else { Write-Host 'Xong.' -ForegroundColor Green }
