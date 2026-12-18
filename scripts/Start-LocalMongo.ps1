$ErrorActionPreference = 'Stop'

& (Join-Path $PSScriptRoot 'Use-StrictFitDrive.ps1')

$strictFitLocal = Join-Path (Split-Path -Parent $PSScriptRoot) '.local'
$strictFitMongoBin = Join-Path $strictFitLocal 'tools\mongodb\mongodb-win32-x86_64-windows-8.2.12\bin\mongod.exe'
if (!(Test-Path -LiteralPath $strictFitMongoBin -PathType Leaf)) {
    throw 'Thiếu MongoDB cục bộ. Chạy scripts\Install-LocalTools.ps1 trước.'
}

$strictFitData = Join-Path $strictFitLocal 'mongodb\data'
$strictFitLog = Join-Path $strictFitLocal 'mongodb\mongod.log'
[System.IO.Directory]::CreateDirectory($strictFitData) | Out-Null

Write-Output 'MongoDB StrictFit sẽ nhận kết nối tại 127.0.0.1:27018. Dùng Ctrl+C để dừng.'
Write-Output "Nhật ký MongoDB: $strictFitLog"
& $strictFitMongoBin --dbpath $strictFitData --logpath $strictFitLog --logappend --bind_ip 127.0.0.1 --port 27018
if ($LASTEXITCODE -ne 0) {
    throw "MongoDB kết thúc với mã $LASTEXITCODE. Xem $strictFitLog."
}
