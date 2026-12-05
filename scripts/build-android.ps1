param(
    [switch]$SkipBuild
)

# Builds the Tunofy release APK, signed with Tunofy's ONE permanent key.
#
# Android lets an installed app update only from an APK signed with the same key, so every
# Tunofy build, for every phone, uses this single key (CN=Tunofy). There is no second
# profile: the old debug-key "install-fix" builds were retired on 2026-12-05.
# Keep %LOCALAPPDATA%\Tunofy\release-signing backed up: without it no update can install.

$ErrorActionPreference = 'Stop'
# A release is never the "Tunofy Dev" test app (see app.config.js / dev-android.ps1).
Remove-Item Env:APP_VARIANT -ErrorAction SilentlyContinue
$projectDir = Split-Path $PSScriptRoot -Parent
$sdkDir = $env:ANDROID_HOME
if (-not $sdkDir) { $sdkDir = $env:ANDROID_SDK_ROOT }
if (-not $sdkDir) { $sdkDir = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$buildTools = Get-ChildItem (Join-Path $sdkDir 'build-tools') -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName 'apksigner.bat') } |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (-not $buildTools) { throw 'Android SDK build tools were not found.' }

# Public SHA-256 fingerprint of Tunofy's permanent signing certificate (CN=Tunofy).
# Not a secret. Any APK signed with another key is refused.
$tunofyCertificate = 'bb1e5c7d3e56e76449e2aa896dc8367019ceca0d2fab55726a576ba1b3f1125a'

$signingDir = Join-Path $env:LOCALAPPDATA 'Tunofy\release-signing'
$keystore = Join-Path $signingDir 'tunofy-release.jks'
$passwordFile = Join-Path $signingDir 'password.dpapi'
$keyAlias = 'tunofy-release'
# Never create a new key: a new key would be a different app identity on every phone.
if (-not (Test-Path $keystore)) {
    throw "Tunofy signing key is missing: $keystore. Restore it from backup; this script will not create one."
}
if (-not (Test-Path $passwordFile)) {
    throw "Tunofy signing key password file is missing: $passwordFile. Restore it from backup."
}

# Refuse before the long build if this version was already released.
$appVersion = (Get-Content (Join-Path $projectDir 'app.json') -Raw | ConvertFrom-Json).expo.version
$releaseDir = Join-Path $projectDir 'releases'
# Naming rule: app name plus version only, no build number.
$apkName = "Tunofy-v$appVersion.apk"
$apkPath = Join-Path $releaseDir $apkName
if ((Test-Path $apkPath) -or (Test-Path "$apkPath.sha256")) {
    throw "Version $appVersion already exists in releases\. Bump expo.version and versionCode in app.json."
}

Push-Location $projectDir
$previousNodeEnv = $env:NODE_ENV
try {
    $env:NODE_ENV = 'production'
    if (-not $SkipBuild) {
        & npm.cmd run typecheck
        if ($LASTEXITCODE -ne 0) { throw 'TypeScript check failed.' }
        & npm.cmd run lint
        if ($LASTEXITCODE -ne 0) { throw 'Lint failed.' }
        & npm.cmd test
        if ($LASTEXITCODE -ne 0) { throw 'Regression tests failed.' }
        # Sync versionCode/versionName and other app.json settings on every build.
        & npx.cmd expo prebuild --platform android --no-install
        if ($LASTEXITCODE -ne 0) { throw 'Android prebuild failed.' }
        Push-Location android
        try {
            & .\gradlew.bat :app:assembleRelease --console=plain --init-script (Join-Path $PSScriptRoot 'android-windows.gradle')
            if ($LASTEXITCODE -ne 0) { throw 'Android release build failed.' }
        } finally { Pop-Location }
    }

    $sourceApk = Join-Path $projectDir 'android\app\build\outputs\apk\release\app-release.apk'
    if (-not (Test-Path $sourceApk)) { throw 'No release APK found. Run without -SkipBuild first.' }

    # Windows encrypts the key password for the current Windows user (DPAPI).
    $securePassword = Get-Content $passwordFile | ConvertTo-SecureString
    $credential = New-Object System.Management.Automation.PSCredential($keyAlias, $securePassword)
    $env:TUNOFY_SIGNING_PASSWORD = $credential.GetNetworkCredential().Password

    New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null
    $stagingDir = Join-Path $projectDir 'build'
    New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null
    $signedApk = Join-Path $stagingDir 'signed-release.apk'
    & (Join-Path $buildTools.FullName 'apksigner.bat') sign --ks $keystore `
        --ks-key-alias $keyAlias --ks-pass env:TUNOFY_SIGNING_PASSWORD `
        --key-pass env:TUNOFY_SIGNING_PASSWORD --v4-signing-enabled false --out $signedApk $sourceApk
    if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
    $signature = & (Join-Path $buildTools.FullName 'apksigner.bat') verify --verbose --print-certs $signedApk
    if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
    $certificate = [regex]::Match(($signature -join "`n"), 'certificate SHA-256 digest: ([0-9a-f]+)').Groups[1].Value
    if ($certificate -ne $tunofyCertificate) {
        throw "APK is not signed with Tunofy's permanent key (got $certificate). Nothing published."
    }
    & (Join-Path $buildTools.FullName 'zipalign.exe') -c -P 16 4 $signedApk
    if ($LASTEXITCODE -ne 0) { throw 'APK alignment verification failed.' }

    if (Test-Path $apkPath) { throw "Refusing to overwrite existing file: $apkPath" }
    Move-Item -LiteralPath $signedApk -Destination $apkPath
    $hash = (Get-FileHash $apkPath -Algorithm SHA256).Hash
    # Standard "hash  filename" line, readable by sha256sum -c and Get-FileHash.
    "$($hash.ToLower())  $apkName" | Set-Content -Encoding ascii "$apkPath.sha256"

    # Keep only the newest app: remove older Tunofy APKs and their checksums.
    Get-ChildItem -LiteralPath $releaseDir -File |
        Where-Object { $_.Name -like 'Tunofy-*.apk*' -and $_.Name -notlike "$apkName*" } |
        ForEach-Object {
            Write-Host "Removing older build: $($_.Name)"
            Remove-Item -LiteralPath $_.FullName
        }

    $signature | Where-Object { $_ -match 'Verifies|certificate DN|certificate SHA-256' } |
        ForEach-Object { Write-Host $_ }
    Write-Host "Release APK: $apkPath"
    Write-Host "SHA-256: $hash"
} finally {
    Remove-Item Env:TUNOFY_SIGNING_PASSWORD -ErrorAction SilentlyContinue
    $env:NODE_ENV = $previousNodeEnv
    Pop-Location
}
