[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$ApiPort = 4000,

    [ValidateRange(1, 65535)]
    [int]$ExpoPort = 8081
)

$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'Use-StrictFitDrive.ps1')

# NDIS: Wireless LAN = 1, Native 802.11 = 9.
$wifiConfigs = Get-NetAdapter -Physical |
    Where-Object { $_.Status -eq 'Up' -and $_.NdisPhysicalMedium -in @(1, 9) } |
    ForEach-Object { Get-NetIPConfiguration -InterfaceIndex $_.ifIndex -ErrorAction SilentlyContinue } |
    Sort-Object @{ Expression = { [bool]$_.IPv4DefaultGateway }; Descending = $true },
        @{ Expression = { $_.NetIPv4Interface.InterfaceMetric } }

$wifiAddress = $wifiConfigs |
    ForEach-Object { $_.IPv4Address } |
    Where-Object {
        $_.AddressState -eq 'Preferred' -and !$_.SkipAsSource -and
        $_.IPAddress -notmatch '^(?:169\.254\.|127\.|0\.)'
    } |
    Select-Object -First 1

if (!$wifiAddress) {
    throw 'Chưa tìm thấy IPv4 trên card Wi-Fi. Hãy kết nối Wi-Fi hoặc hotspot rồi chạy lại.'
}

$wifiIp = $wifiAddress.IPAddress
$apiUrl = 'http://{0}:{1}/api' -f $wifiIp, $ApiPort
$previousApiUrl = $env:EXPO_PUBLIC_API_URL
$previousPackagerHostname = $env:REACT_NATIVE_PACKAGER_HOSTNAME

Write-Output "Wi-Fi $($wifiAddress.InterfaceAlias) ($wifiIp)"
Write-Output "API StrictFit $apiUrl"

Push-Location -LiteralPath (Join-Path (Split-Path -Parent $PSScriptRoot) 'mobile')
try {
    $env:EXPO_PUBLIC_API_URL = $apiUrl
    $env:REACT_NATIVE_PACKAGER_HOSTNAME = $wifiIp
    npm.cmd start -- --go --lan --port $ExpoPort
    if ($LASTEXITCODE -ne 0) { throw "Expo kết thúc với mã $LASTEXITCODE." }
} finally {
    $env:EXPO_PUBLIC_API_URL = $previousApiUrl
    $env:REACT_NATIVE_PACKAGER_HOSTNAME = $previousPackagerHostname
    Pop-Location
}
