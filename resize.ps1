Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile('C:\Users\sandi\.gemini\antigravity\brain\d7dbe3e5-fad4-4414-b35a-e6dca7dd8abc\wooden_arrow_transparent_v2_1775918277728.png')
# Target size 96x96 for "a bit bigger" feel
$bmp = New-Object System.Drawing.Bitmap(96, 96, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($img, 0, 0, 96, 96)

# Make white background transparent (handling pure white)
$bmp.MakeTransparent([System.Drawing.Color]::White)

$bmp.Save('C:\Users\sandi\myPC\Documents\GuptaAnime\Gupta\public\assets\cursor\wooden_arrow.png', [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
$img.Dispose()
