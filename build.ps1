$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ModuleDir = Join-Path $RootDir 'auto_proxy'
$DistDir = Join-Path $RootDir 'dist'
$PropPath = Join-Path $ModuleDir 'module.prop'

if (-not (Test-Path $PropPath)) {
  throw "module.prop not found at: $PropPath"
}

$Version = 'v1.0.0'
foreach ($line in Get-Content -Path $PropPath -Encoding UTF8) {
  if ($line -match '^version=(.+)$') {
    $Version = $Matches[1].Trim()
    break
  }
}

if (-not (Test-Path $DistDir)) {
  New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
}

$ZipName = "auto_proxy-$Version.zip"
$ZipPath = Join-Path $DistDir $ZipName
if (Test-Path $ZipPath) {
  Remove-Item -Path $ZipPath -Force
}

$TextExtensions = @('.sh', '.prop', '.html', '.css', '.js', '.txt', '.md')
$ExecNames = @('update-binary', 'service.sh', 'uninstall.sh', 'watcher.sh', 'control.sh')

$FileStream = [System.IO.File]::Open($ZipPath, [System.IO.FileMode]::Create)
$Archive = New-Object System.IO.Compression.ZipArchive($FileStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)

try {
  $BaseLen = $ModuleDir.TrimEnd('\', '/').Length + 1
  $Files = Get-ChildItem -Path $ModuleDir -Recurse -File | Sort-Object FullName

  foreach ($File in $Files) {
    $RelPath = $File.FullName.Substring($BaseLen).Replace('\', '/')
    $Entry = $Archive.CreateEntry($RelPath, [System.IO.Compression.CompressionLevel]::Optimal)

    $IsExec = ($File.Extension -eq '.sh') -or ($ExecNames -contains $File.Name)
    # Set Unix file mode in upper 16 bits of ExternalAttributes (S_IFREG | 0755 or 0644)
    if ($IsExec) {
      $Entry.ExternalAttributes = ([int]0x81ED) -shl 16
    } else {
      $Entry.ExternalAttributes = ([int]0x81A4) -shl 16
    }

    $EntryStream = $Entry.Open()
    try {
      $IsText = ($TextExtensions -contains $File.Extension.ToLowerInvariant()) -or ($File.Name -eq 'update-binary') -or ($File.Name -eq 'updater-script')
      if ($IsText) {
        $Bytes = [System.IO.File]::ReadAllBytes($File.FullName)
        # Normalize CRLF -> LF just in case
        $Text = [System.Text.Encoding]::UTF8.GetString($Bytes).Replace("`r`n", "`n").Replace("`r", "`n")
        $Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        $OutBytes = $Utf8NoBom.GetBytes($Text)
        $EntryStream.Write($OutBytes, 0, $OutBytes.Length)
      } else {
        $SrcStream = [System.IO.File]::OpenRead($File.FullName)
        try {
          $SrcStream.CopyTo($EntryStream)
        } finally {
          $SrcStream.Dispose()
        }
      }
    } finally {
      $EntryStream.Dispose()
    }
  }
} finally {
  $Archive.Dispose()
  $FileStream.Dispose()
}

$SizeKB = [Math]::Round((Get-Item $ZipPath).Length / 1KB, 2)
Write-Host "Built KernelSU module package: $ZipPath ($SizeKB KB)"
