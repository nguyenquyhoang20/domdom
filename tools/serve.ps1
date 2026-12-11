# Tiny static file server for testing the web folder locally (no Node/Python needed).
# Run:  powershell -ExecutionPolicy Bypass -File tools\serve.ps1 [-Port 8080]
# -SaveDir <folder>: also accept  POST /__save/<name>.png|jpg|json  and write the body into that folder
#                    (used by tools/art/index.html to save the game's generated pictures).
param([int]$Port = 8080, [string]$Root = (Join-Path $PSScriptRoot '..\web'), [string]$SaveDir = '')

$root = (Resolve-Path $Root).Path
if ($SaveDir) { New-Item -ItemType Directory -Force $SaveDir | Out-Null; $SaveDir = (Resolve-Path $SaveDir).Path }
$types = @{
    '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
    '.webmanifest' = 'application/manifest+json; charset=utf-8'
    '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
    '.txt' = 'text/plain; charset=utf-8'; '.wasm' = 'application/wasm'; '.bin' = 'application/octet-stream'
    '.cconb' = 'application/octet-stream'; '.mp3' = 'audio/mpeg'; '.webp' = 'image/webp'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $root at http://localhost:$Port/  (Ctrl+C to stop)"

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request; $res = $ctx.Response
        try {
            $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
            if ($req.HttpMethod -eq 'POST') {
                if (-not $SaveDir -or $rel -notmatch '^__save/([a-z0-9_\-]+\.(png|jpg|json))$') { $res.StatusCode = 403; continue }
                $ms = New-Object IO.MemoryStream
                $req.InputStream.CopyTo($ms)
                [IO.File]::WriteAllBytes((Join-Path $SaveDir $Matches[1]), $ms.ToArray())
                Write-Host "SAVED $($Matches[1]) ($($ms.Length) bytes)"
                continue
            }
            $path = [IO.Path]::GetFullPath((Join-Path $root $rel))
            if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) { $res.StatusCode = 403; continue }
            if ((Test-Path $path -PathType Container)) {
                if (-not $req.Url.AbsolutePath.EndsWith('/')) {
                    $res.StatusCode = 301; $res.RedirectLocation = $req.Url.AbsolutePath + '/'; continue
                }
                $path = Join-Path $path 'index.html'
            }
            if (Test-Path $path -PathType Leaf) {
                $bytes = [IO.File]::ReadAllBytes($path)
                $ext = [IO.Path]::GetExtension($path).ToLower()
                $res.ContentType = if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' }
                $res.Headers['Cache-Control'] = 'no-cache'
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                Write-Host "200 $($req.Url.AbsolutePath)"
            } else {
                $res.StatusCode = 404
                Write-Host "404 $($req.Url.AbsolutePath)"
            }
        } catch {
            Write-Host "ERR $($req.Url.AbsolutePath): $($_.Exception.Message)"
        } finally { try { $res.Close() } catch {} }
    }
} finally { $listener.Stop() }
