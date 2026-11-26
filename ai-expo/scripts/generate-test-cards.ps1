$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$project = Split-Path -Parent $PSScriptRoot
$colors = '#163F67', '#176052', '#533C80', '#9B421E', '#344452'
$font = New-Object System.Drawing.Font('Segoe UI', 330, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$format = New-Object System.Drawing.StringFormat
$format.Alignment = [System.Drawing.StringAlignment]::Center
$format.LineAlignment = [System.Drawing.StringAlignment]::Center
$bounds = New-Object System.Drawing.RectangleF(0, 0, 1280, 720)
try {
  foreach ($floor in 2..6) {
    $folder = Join-Path $project "content/floor-$floor/cards"
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $color = [System.Drawing.ColorTranslator]::FromHtml($colors[$floor - 2])
    foreach ($number in 1..3) {
      $name = 'slide-{0:D2}.png' -f $number
      $path = Join-Path $folder $name
      if (Test-Path -LiteralPath $path) {
        Write-Output "Reused floor-$floor/cards/$name"
        continue
      }
      $bitmap = New-Object System.Drawing.Bitmap(1280, 720)
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      try {
        $graphics.Clear($color)
        $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
        $graphics.DrawString([string]$number, $font, [System.Drawing.Brushes]::White, $bounds, $format)
        try {
          $stream = [IO.File]::Open($path, [IO.FileMode]::CreateNew)
        } catch [IO.IOException] {
          if (!(Test-Path -LiteralPath $path)) { throw }
          Write-Output "Reused floor-$floor/cards/$name"
          continue
        }
        try { $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png) }
        finally { $stream.Dispose() }
        Write-Output "Created floor-$floor/cards/$name"
      } finally {
        $graphics.Dispose()
        $bitmap.Dispose()
      }
    }
  }
} finally {
  $font.Dispose()
  $format.Dispose()
}