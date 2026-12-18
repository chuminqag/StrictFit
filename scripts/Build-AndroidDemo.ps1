[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [uri]$ApiUrl,

    [ValidateSet('armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64')]
    [string[]]$Architectures = @('armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64')
)

$ErrorActionPreference = 'Stop'
if (!$ApiUrl.IsAbsoluteUri -or $ApiUrl.Scheme -notin @('https', 'http') -or
    $ApiUrl.AbsolutePath.TrimEnd('/') -ne '/api' -or $ApiUrl.UserInfo -or $ApiUrl.Query -or $ApiUrl.Fragment) {
    throw 'Nhập URL gốc của API StrictFit, ví dụ http://192.168.1.20:4000/api.'
}
& (Join-Path $PSScriptRoot 'Use-StrictFitDrive.ps1')
$root = Split-Path -Parent $PSScriptRoot
$mobile = Join-Path $root 'mobile'
$sdkRoot = $env:ANDROID_HOME
if (!$sdkRoot -or !(Test-Path -LiteralPath (Join-Path $sdkRoot 'platforms') -PathType Container) -or
    !(Test-Path -LiteralPath (Join-Path $sdkRoot 'build-tools') -PathType Container)) {
    throw 'Cài Android SDK Platform và Build Tools trên ổ D rồi chạy lại.'
}
if (!$env:JAVA_HOME -or !(Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin\java.exe') -PathType Leaf)) {
    throw 'Cài JDK trên ổ D và đặt JAVA_HOME trước khi chạy lại.'
}

$stage = Join-Path $root ('.local\android\b-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
[IO.Directory]::CreateDirectory($stage) | Out-Null
foreach ($item in @('app.json', 'app.config.js', 'App.js', 'index.js', 'package.json', 'package-lock.json', 'src')) {
    Copy-Item -LiteralPath (Join-Path $mobile $item) -Destination $stage -Recurse
}

$previousApi = $env:EXPO_PUBLIC_API_URL
$previousLocalHttp = $env:STRICTFIT_ANDROID_LOCAL_HTTP
Push-Location -LiteralPath $stage
try {
    $env:EXPO_PUBLIC_API_URL = $ApiUrl.AbsoluteUri.TrimEnd('/')
    $env:STRICTFIT_ANDROID_LOCAL_HTTP = if ($ApiUrl.Scheme -eq 'http') { '1' } else { '0' }
    Write-Output "Thư mục build: $stage"
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Không khôi phục được dependency mobile.' }
    npx.cmd expo prebuild --platform android --no-install
    if ($LASTEXITCODE -ne 0) { throw 'Expo Prebuild gặp lỗi.' }
    $windowsCmakeConfig = @'
// Windows Ninja needs shortened object paths for React Native's generated C++.
subprojects { module ->
    ['com.android.application', 'com.android.library'].each { pluginId ->
        module.pluginManager.withPlugin(pluginId) {
            module.androidComponents.finalizeDsl { dsl ->
                dsl.defaultConfig.externalNativeBuild.cmake.arguments.add('-DCMAKE_OBJECT_PATH_MAX=250')
            }
        }
    }
}
'@
    $rootGradle = Join-Path $stage 'android\build.gradle'
    $gradleSource = [IO.File]::ReadAllText($rootGradle)
    $plugin = [regex]::Match($gradleSource, '(?m)^apply plugin:')
    if (!$plugin.Success) { throw 'Không tìm thấy khai báo plugin Android trong thư mục build.' }
    [IO.File]::WriteAllText($rootGradle, $gradleSource.Insert($plugin.Index, $windowsCmakeConfig + [Environment]::NewLine))
    Set-Location -LiteralPath (Join-Path $stage 'android')
    # Limit native build concurrency on the demo laptop. Specify the ABIs in the resulting APK.
    $abiOption = '-PreactNativeArchitectures=' + ($Architectures -join ',')
    .\gradlew.bat :app:assembleRelease --max-workers=2 --no-daemon $abiOption
    if ($LASTEXITCODE -ne 0) { throw "Gradle chưa tạo được APK. Xem đầu ra trong $stage." }
    $apk = Join-Path $stage 'android\app\build\outputs\apk\release\app-release.apk'
    if (!(Test-Path -LiteralPath $apk)) { throw 'Không tìm thấy APK tại thư mục mặc định của Gradle.' }
    $outputDirectory = Join-Path $root '.local\android'
    [IO.Directory]::CreateDirectory($outputDirectory) | Out-Null
    $stableApk = Join-Path $outputDirectory 'StrictFit-0.1.0-demo.apk'
    Copy-Item -LiteralPath $apk -Destination $stableApk -Force
    Write-Output "APK demo: $stableApk"
    Write-Output "SHA-256: $((Get-FileHash -LiteralPath $stableApk -Algorithm SHA256).Hash)"
} finally {
    $env:EXPO_PUBLIC_API_URL = $previousApi
    $env:STRICTFIT_ANDROID_LOCAL_HTTP = $previousLocalHttp
    Pop-Location
}
