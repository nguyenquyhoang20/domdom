# Creates assets/Main.scene for the DomDom Cocos project: a 2D Canvas (720x1280) with the
# FireflyGame component already attached, and sets the project's design resolution.
# Run while Cocos Creator is CLOSED:  powershell -ExecutionPolicy Bypass -File tools\make-cocos-scene.ps1
param(
    [string]$Project = 'D:\game\cocos\DomDom',
    [string]$Creator = 'D:\ProgramData\cocos\editors\Creator\3.8.8'
)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding $false

# Cocos stores a user component's class id as the script uuid "compressed" to 23 chars:
# first 5 hex digits kept, the other 27 hex digits packed 3-at-a-time into 2 base64 chars.
function Compress-Uuid([string]$uuid) {
    $K = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
    $hex = $uuid.Replace('-', '')
    $out = $hex.Substring(0, 5)
    $rest = $hex.Substring(5)
    for ($i = 0; $i -lt 9; $i++) {
        $v = [Convert]::ToInt32($rest.Substring($i * 3, 3), 16)
        $out += $K[$v -shr 6] + $K[$v -band 63]
    }
    return $out
}

$scriptMeta = Get-Content "$Project\assets\scripts\FireflyGame.ts.meta" -Raw | ConvertFrom-Json
$classId = Compress-Uuid $scriptMeta.uuid

$template = "$Creator\resources\resources\3d\engine\editor\assets\default_file_content\scene\scene-2d.scene"
$scene = Get-Content $template -Raw -Encoding UTF8 | ConvertFrom-Json

$sceneMetaPath = "$Project\assets\Main.scene.meta"
$sceneUuid = if (Test-Path $sceneMetaPath) { (Get-Content $sceneMetaPath -Raw | ConvertFrom-Json).uuid } else { [guid]::NewGuid().ToString() }

$scene[0]._name = 'Main'
$scene[1]._name = 'Main'
$scene[1]._id = $sceneUuid
$scene[2]._lpos.x = 360; $scene[2]._lpos.y = 640          # Canvas centre
$scene[5]._contentSize.width = 720; $scene[5]._contentSize.height = 1280

$compIndex = $scene.Count
$scene[2]._components += [pscustomobject]@{ __id__ = $compIndex }
$component = [pscustomobject][ordered]@{
    __type__         = $classId
    _name            = ''
    _objFlags        = 0
    __editorExtras__ = [pscustomobject]@{}
    node             = [pscustomobject]@{ __id__ = 2 }
    _enabled         = $true
    __prefab         = $null
    _id              = 'fireflyGameComp000001'
}
$scene = @($scene) + $component

[IO.File]::WriteAllText("$Project\assets\Main.scene", ($scene | ConvertTo-Json -Depth 32), $utf8)
$meta = [ordered]@{ ver = '1.1.50'; importer = 'scene'; imported = $true; uuid = $sceneUuid; files = @('.json'); subMetas = @{}; userData = @{} }
[IO.File]::WriteAllText($sceneMetaPath, ($meta | ConvertTo-Json -Depth 5), $utf8)

# design resolution 720x1280, fit width
$projSettings = "$Project\settings\v2\packages\project.json"
$ps = if (Test-Path $projSettings) { Get-Content $projSettings -Raw | ConvertFrom-Json } else { [pscustomobject]@{ __version__ = '1.0.6' } }
$general = [pscustomobject]@{ designResolution = [pscustomobject]@{ width = 720; height = 1280; fitWidth = $true; fitHeight = $false } }
$ps | Add-Member -NotePropertyName general -NotePropertyValue $general -Force
[IO.File]::WriteAllText($projSettings, ($ps | ConvertTo-Json -Depth 10), $utf8)

"Scene uuid : $sceneUuid"
"Class id   : $classId  (script $($scriptMeta.uuid))"
