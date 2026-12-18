$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

& (Join-Path $PSScriptRoot 'Use-StrictFitDrive.ps1')

$strictFitLocal = Join-Path (Split-Path -Parent $PSScriptRoot) '.local'
$strictFitDownloads = Join-Path $strictFitLocal 'downloads'
$strictFitTools = Join-Path $strictFitLocal 'tools'
[System.IO.Directory]::CreateDirectory($strictFitDownloads) | Out-Null

# SHA-256 được công bố cùng bản phát hành của từng nhà cung cấp.
$strictFitArchives = @(
    @{
        Name = 'MinGit 2.56.1'
        Url = 'https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.1/MinGit-2.56.1-64-bit.zip'
        Sha256 = '4a92850b6e917da4fd010669b614b55dccf5b0ec333a534cc4be4700dfefdafd'
        Destination = Join-Path $strictFitTools 'git'
        Executable = 'cmd\git.exe'
    }
    @{
        Name = 'MongoDB 8.2.12'
        Url = 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.2.12.zip'
        Sha256 = 'a45fca0ea0ff5dd8ab00bc10b103df33177cb519839e05f36dfe841a84cd21cd'
        Destination = Join-Path $strictFitTools 'mongodb'
        Executable = 'mongodb-win32-x86_64-windows-8.2.12\bin\mongod.exe'
    }
)

foreach ($strictFitTool in $strictFitArchives) {
    $strictFitExe = Join-Path $strictFitTool.Destination $strictFitTool.Executable
    if (Test-Path -LiteralPath $strictFitExe -PathType Leaf) {
        Write-Output "Đã có $($strictFitTool.Name) tại $strictFitExe"
        continue
    }

    $strictFitArchive = Join-Path $strictFitDownloads ([System.IO.Path]::GetFileName($strictFitTool.Url))
    if (!(Test-Path -LiteralPath $strictFitArchive -PathType Leaf) -or
        (Get-FileHash -LiteralPath $strictFitArchive -Algorithm SHA256).Hash -ne $strictFitTool.Sha256) {
        Write-Output "Đang tải $($strictFitTool.Name) xuống ổ D."
        Invoke-WebRequest -UseBasicParsing -Uri $strictFitTool.Url -OutFile $strictFitArchive -TimeoutSec 180
    }
    if ((Get-FileHash -LiteralPath $strictFitArchive -Algorithm SHA256).Hash -ne $strictFitTool.Sha256) {
        throw "SHA-256 sai cho $($strictFitTool.Name)."
    }

    Expand-Archive -LiteralPath $strictFitArchive -DestinationPath $strictFitTool.Destination -Force
    if (!(Test-Path -LiteralPath $strictFitExe -PathType Leaf)) {
        throw "Không tìm thấy chương trình sau khi giải nén $($strictFitTool.Name)."
    }
    Write-Output "Đã giải nén $($strictFitTool.Name) tại $strictFitExe"
}
