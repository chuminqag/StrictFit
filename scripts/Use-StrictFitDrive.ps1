$ErrorActionPreference = 'Stop'

$strictFitRoot = Split-Path -Parent $PSScriptRoot
if ([System.IO.Path]::GetPathRoot($strictFitRoot) -ne 'D:\') {
    throw 'StrictFit phải chạy từ workspace trên ổ D:.'
}

$strictFitLocal = Join-Path $strictFitRoot '.local'
$strictFitNode = Get-Command node.exe -ErrorAction SilentlyContinue
$strictFitNodeDir = if ($strictFitNode.Path -like 'D:\*') {
    Split-Path -Parent $strictFitNode.Path
} else {
    'D:\Nodejs'
}
if (!(Test-Path -LiteralPath (Join-Path $strictFitNodeDir 'npm.cmd') -PathType Leaf)) {
    throw 'Cần Node.js và npm trên ổ D:. Thêm thư mục cài Node.js trên D vào PATH.'
}

$strictFitDirs = [ordered]@{
    TEMP = Join-Path $strictFitLocal 'tmp'
    NPM_CONFIG_CACHE = Join-Path $strictFitLocal 'npm-cache'
    NPM_CONFIG_PREFIX = Join-Path $strictFitLocal 'npm-global'
    # Expo SDK 58 nhận thư mục cấu hình từ biến này qua môi trường shell.
    __UNSAFE_EXPO_HOME_DIRECTORY = Join-Path $strictFitLocal 'expo'
    ANDROID_USER_HOME = Join-Path $strictFitLocal 'android'
    ANDROID_AVD_HOME = Join-Path $strictFitLocal 'android\avd'
    GRADLE_USER_HOME = Join-Path $strictFitLocal 'gradle'
}
foreach ($strictFitEntry in $strictFitDirs.GetEnumerator()) {
    [System.IO.Directory]::CreateDirectory($strictFitEntry.Value) | Out-Null
    [Environment]::SetEnvironmentVariable($strictFitEntry.Key, $strictFitEntry.Value, 'Process')
}

$env:TMP = $env:TEMP
$env:NPM_CONFIG_USERCONFIG = Join-Path $strictFitLocal 'user.npmrc'
$env:NPM_CONFIG_GLOBALCONFIG = Join-Path $strictFitLocal 'global.npmrc'
$env:GIT_CONFIG_GLOBAL = Join-Path $strictFitLocal 'gitconfig'
$env:GIT_CONFIG_NOSYSTEM = '1'
$env:EXPO_NO_TELEMETRY = '1'
$env:ANDROID_EMULATOR_HOME = $env:ANDROID_USER_HOME

$strictFitToolPaths = @($strictFitNodeDir)
$strictFitGitDir = Join-Path $strictFitLocal 'tools\git\cmd'
if (Test-Path -LiteralPath (Join-Path $strictFitGitDir 'git.exe') -PathType Leaf) {
    $strictFitToolPaths += $strictFitGitDir
}

$strictFitSdk = if ($env:ANDROID_HOME -like 'D:\*') { $env:ANDROID_HOME } else { 'D:\AndStu' }
$strictFitSdkTools = Join-Path $strictFitSdk 'platform-tools'
if (Test-Path -LiteralPath (Join-Path $strictFitSdkTools 'adb.exe') -PathType Leaf) {
    $env:ANDROID_HOME = $strictFitSdk
    $env:ANDROID_SDK_ROOT = $strictFitSdk
    $strictFitToolPaths += $strictFitSdkTools
}

$strictFitJava = if ($env:JAVA_HOME -like 'D:\*') { $env:JAVA_HOME } else { 'D:\AndroidStu\jbr' }
$strictFitJavaBin = Join-Path $strictFitJava 'bin'
if (Test-Path -LiteralPath (Join-Path $strictFitJavaBin 'java.exe') -PathType Leaf) {
    $env:JAVA_HOME = $strictFitJava
    $strictFitToolPaths += $strictFitJavaBin
}

$strictFitPath = $strictFitToolPaths + ($env:Path -split ';')
$env:Path = ($strictFitPath | Where-Object { $_ } | Select-Object -Unique) -join ';'
