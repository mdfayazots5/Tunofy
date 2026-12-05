param(
    # Build and install the "Tunofy Dev" test app first (needed once, and after native
    # changes such as app.json, plugins or new native packages). Without it, the script only
    # reconnects USB and starts the live code server.
    [switch]$Build
)

# Live testing on a phone over USB.
#
# "Tunofy Dev" (com.tunofy.app.dev, debug key) installs next to the real Tunofy and loads
# its JavaScript from this PC. Save a file and the phone refreshes in seconds; no APK
# rebuild. Release APKs still come only from scripts/build-android.ps1.

$ErrorActionPreference = 'Stop'
$projectDir = Split-Path $PSScriptRoot -Parent
$sdkDir = $env:ANDROID_HOME
if (-not $sdkDir) { $sdkDir = $env:ANDROID_SDK_ROOT }
if (-not $sdkDir) { $sdkDir = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adb = Join-Path $sdkDir 'platform-tools\adb.exe'
if (-not (Test-Path $adb)) { throw "adb not found: $adb" }

$devices = (& $adb devices) | Select-Object -Skip 1 | Where-Object { $_ -match '\tdevice$' }
if (-not $devices) { throw 'No phone connected. Plug it in by USB with USB debugging on.' }

Push-Location $projectDir
$previousVariant = $env:APP_VARIANT
try {
    if ($Build) {
        $env:APP_VARIANT = 'development'
        # Regenerate android/ as the Dev app. The release script regenerates it again
        # (without APP_VARIANT) before every release build.
        & npx.cmd expo prebuild --platform android --no-install
        if ($LASTEXITCODE -ne 0) { throw 'Dev prebuild failed.' }

        # Build only for this phone's CPU: much faster than all four.
        $abi = (& $adb shell getprop ro.product.cpu.abi).Trim()
        Push-Location android
        try {
            & .\gradlew.bat :app:assembleDebug --console=plain `
                "-PreactNativeArchitectures=$abi" `
                --init-script (Join-Path $PSScriptRoot 'android-windows.gradle')
            if ($LASTEXITCODE -ne 0) { throw 'Dev build failed.' }
        } finally { Pop-Location }

        $apk = Join-Path $projectDir 'android\app\build\outputs\apk\debug\app-debug.apk'
        # --user 0: install for the phone's owner only, never for Guest or other users.
        & $adb install -r --user 0 $apk
        if ($LASTEXITCODE -ne 0) { throw 'Dev app install failed.' }
    }

    # The phone reaches this PC's code server through the USB cable.
    & $adb reverse tcp:8081 tcp:8081
    if ($LASTEXITCODE -ne 0) { throw 'adb reverse failed.' }

    Write-Host 'Starting the live code server. Open "Tunofy Dev" on the phone.'
    $env:APP_VARIANT = 'development'
    & npx.cmd expo start --port 8081
} finally {
    $env:APP_VARIANT = $previousVariant
    Pop-Location
}
