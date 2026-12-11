# Generates the app icons (PNG) into web\icons using System.Drawing.
# Run:  powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$out = Join-Path $PSScriptRoot '..\web\icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Icon([int]$size, [string]$path, [bool]$maskable) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $s = $size / 512.0

    # background: full square for maskable, rounded square otherwise
    $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#f4ad43'))
    if ($maskable) { $g.FillRectangle($bg, 0, 0, $size, $size) }
    else {
        $r = 110 * $s; $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
        $gp.AddArc(0, 0, 2*$r, 2*$r, 180, 90); $gp.AddArc($size-2*$r, 0, 2*$r, 2*$r, 270, 90)
        $gp.AddArc($size-2*$r, $size-2*$r, 2*$r, 2*$r, 0, 90); $gp.AddArc(0, $size-2*$r, 2*$r, 2*$r, 90, 90)
        $gp.CloseFigure(); $g.FillPath($bg, $gp)
    }

    # yarn ball (kept inside the maskable safe zone)
    $k = if ($maskable) { 0.78 } else { 1.0 }
    $cx = 256 * $s; $cy = 266 * $s; $R = 150 * $s * $k
    $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(60, 90, 50, 10))
    $g.FillEllipse($shadow, $cx - $R + 8*$s, $cy - $R + 12*$s, 2*$R, 2*$R)
    $ball = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#7c6bd6'))
    $g.FillEllipse($ball, $cx - $R, $cy - $R, 2*$R, 2*$R)

    $pen = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#b3a8f0')), (12 * $s * $k)
    $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clip.AddEllipse($cx - $R, $cy - $R, 2*$R, 2*$R); $g.SetClip($clip)
    foreach ($i in -2..2) {
        $o = $i * 0.42 * $R
        $g.DrawArc($pen, $cx - 1.6*$R + $o, $cy - 1.1*$R, 2.2*$R, 2.2*$R, 300, 120)
    }
    $g.ResetClip()

    # loose thread + needle
    $thread = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#7c6bd6')), (12 * $s * $k)
    $thread.StartCap = 'Round'; $thread.EndCap = 'Round'
    $g.DrawBezier($thread, $cx + 0.85*$R, $cy + 0.45*$R, $cx + 1.35*$R, $cy + 0.9*$R, $cx + 1.2*$R, $cy - 0.6*$R, $cx + 0.95*$R, $cy - 1.25*$R)
    $needle = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#ffffff')), (14 * $s * $k)
    $needle.StartCap = 'Round'; $needle.EndCap = 'Round'
    $g.DrawLine($needle, $cx + 0.55*$R, $cy - 1.45*$R, $cx + 1.25*$R, $cy - 0.75*$R)

    $hl = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(110, 255, 255, 255))
    $g.FillEllipse($hl, $cx - 0.62*$R, $cy - 0.7*$R, 0.5*$R, 0.32*$R)

    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
}

New-Icon 192 (Join-Path $out 'icon-192.png') $false
New-Icon 512 (Join-Path $out 'icon-512.png') $false
New-Icon 512 (Join-Path $out 'maskable-512.png') $true
Get-ChildItem $out | Select-Object Name, Length
