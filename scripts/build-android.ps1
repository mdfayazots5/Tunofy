param(
    [switch]$SkipBuild,
    [ValidateSet('OriginalInstall', 'Release')]
    [string]$SigningProfile = 'OriginalInstall'
)

$ErrorActionPreference = 'Stop'
$projectDir = Split-Path $PSScriptRoot -Parent
$sdkDir = $env:ANDROID_HOME
if (-not $sdkDir) { $sdkDir = $env:ANDROID_SDK_ROOT }
if (-not $sdkDir) { $sdkDir = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$buildTools = Get-ChildItem (Join-Path $sdkDir 'build-tools') -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName 'apksigner.bat') } |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (-not $buildTools) { throw 'Android SDK build tools were not found.' }
$keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe'
if (-not (Test-Path $keytool)) { throw 'Set JAVA_HOME to the Android Studio JDK.' }
# SHA-256 of the debug-keystore certificate. A release APK must never carry it.
$debugCertificate = 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c'
if ($SigningProfile -eq 'Release') {
    # Refuse before the long build if this version was already released.
    $releaseVersion = (Get-Content (Join-Path $projectDir 'app.json') -Raw | ConvertFrom-Json).expo.version
    $releaseApk = Join-Path $projectDir "releases\Tunofy-v$releaseVersion.apk"
    if ((Test-Path $releaseApk) -or (Test-Path "$releaseApk.sha256")) {
        throw "Version $releaseVersion already exists in releases\. Bump expo.version in app.json."
    }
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

    # Android updates must keep the certificate of the installed application.
    # Preserve the original testing key outside generated android/ and share/.
    $signingDir = Join-Path $env:LOCALAPPDATA 'Tunofy\release-signing'
    New-Item -ItemType Directory -Path $signingDir -Force | Out-Null
    if ($SigningProfile -eq 'OriginalInstall') {
        $keystore = Join-Path $signingDir 'tunofy-original-install.jks'
        if (-not (Test-Path $keystore)) {
            $originalKey = Join-Path $projectDir 'android\app\debug.keystore'
            if (-not (Test-Path $originalKey)) { throw 'The original installation signing key is missing.' }
            Copy-Item $originalKey $keystore
        }
        $keyAlias = 'androiddebugkey'
        $env:TUNOFY_SIGNING_PASSWORD = 'android'
        # Public fingerprint from the original app-debug.apk, not a secret.
        $expectedCertificate = 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c'
    } else {
        # Keep the separate release key for phones already using that certificate.
        # Windows encrypts its password for the current Windows user using DPAPI.
        $keystore = Join-Path $signingDir 'tunofy-release.jks'
        $passwordFile = Join-Path $signingDir 'password.dpapi'
        if ((Test-Path $keystore) -and -not (Test-Path $passwordFile)) {
            throw "The existing signing key is missing its password file: $signingDir"
        }
        if (-not (Test-Path $passwordFile)) {
            $randomBytes = New-Object byte[] 32
            $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
            try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
            $securePassword = ConvertTo-SecureString ([Convert]::ToBase64String($randomBytes)) -AsPlainText -Force
            $securePassword | ConvertFrom-SecureString | Set-Content $passwordFile
        }
        $securePassword = Get-Content $passwordFile | ConvertTo-SecureString
        $credential = New-Object System.Management.Automation.PSCredential('tunofy-release', $securePassword)
        $env:TUNOFY_SIGNING_PASSWORD = $credential.GetNetworkCredential().Password
        $keyAlias = 'tunofy-release'
        # Never create a new release key implicitly: a new key means a new app identity.
        if (-not (Test-Path $keystore)) {
            throw "Release signing key is missing: $keystore. Restore it from backup; this script will not create one."
        }
    }

    $appVersion = (Get-Content app.json -Raw | ConvertFrom-Json).expo.version
    $shareDir = Join-Path $projectDir 'share'
    $apkName = "Tunofy-$appVersion-android.apk"
    $instructionsFile = 'INSTALL-ANDROID.txt'
    if ($SigningProfile -eq 'OriginalInstall') {
        $shareDir = Join-Path $shareDir 'install-fix'
        $apkName = "Tunofy-$appVersion-install-fix.apk"
        $instructionsFile = 'INSTALL-ORIGINAL-INSTALL.txt'
    } elseif ($SigningProfile -eq 'Release') {
        # Naming rule: app name plus version only, no build number.
        $shareDir = Join-Path $projectDir 'releases'
        $apkName = "Tunofy-v$appVersion.apk"
    }
    New-Item -ItemType Directory -Path $shareDir -Force | Out-Null
    $apkPath = Join-Path $shareDir $apkName
    $stagingDir = Join-Path $projectDir 'build'
    New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null
    $signedApk = Join-Path $stagingDir "signed-$SigningProfile.apk"
    & (Join-Path $buildTools.FullName 'apksigner.bat') sign --ks $keystore `
        --ks-key-alias $keyAlias --ks-pass env:TUNOFY_SIGNING_PASSWORD `
        --key-pass env:TUNOFY_SIGNING_PASSWORD --v4-signing-enabled false --out $signedApk $sourceApk
    if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
    $signature = & (Join-Path $buildTools.FullName 'apksigner.bat') verify --verbose --print-certs $signedApk
    if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
    if ($SigningProfile -eq 'OriginalInstall') {
        $certificate = [regex]::Match(($signature -join "`n"), 'certificate SHA-256 digest: ([0-9a-f]+)').Groups[1].Value
        if ($certificate -ne $expectedCertificate) {
            throw 'Signing certificate does not match the original Tunofy installation. No APK published.'
        }
    }
    if ($SigningProfile -eq 'Release') {
        $releaseCertificate = [regex]::Match(($signature -join "`n"), 'certificate SHA-256 digest: ([0-9a-f]+)').Groups[1].Value
        if ($releaseCertificate -eq $debugCertificate) { throw 'Release APK is signed with the debug certificate. Nothing published.' }
    }
    & (Join-Path $buildTools.FullName 'zipalign.exe') -c -P 16 4 $signedApk
    if ($LASTEXITCODE -ne 0) { throw 'APK alignment verification failed.' }
    if (Test-Path $apkPath) { throw "Refusing to overwrite existing file: $apkPath" }
    Move-Item -LiteralPath $signedApk -Destination $apkPath
    $hash = (Get-FileHash $apkPath -Algorithm SHA256).Hash
    # Keep only the newest app in this folder: remove older Tunofy APKs and their checksums.
    Get-ChildItem -LiteralPath $shareDir -File |
        Where-Object { $_.Name -like 'Tunofy-*.apk*' -and $_.Name -notlike "$apkName*" } |
        ForEach-Object {
            Write-Host "Removing older build: $($_.Name)"
            Remove-Item -LiteralPath $_.FullName
        }
    if ($SigningProfile -eq 'Release') {
        # Standard "hash  filename" line, readable by sha256sum -c and Get-FileHash.
        "$($hash.ToLower())  $apkName" | Set-Content -Encoding ascii "$apkPath.sha256"
        Write-Host "Release APK: $apkPath"
        Write-Host "SHA-256: $hash"
        return
    }
    "$hash  $apkName" | Set-Content (Join-Path $shareDir 'SHA256.txt')
    @(
        "Tunofy $appVersion - Android release"
        "Signing profile: $SigningProfile"
        "Built: $([DateTimeOffset]::UtcNow.ToString('u'))"
        "File: $apkName"
        "Bytes: $((Get-Item $apkPath).Length)"
        "SHA256: $hash"
        ''
        $signature
    ) | Set-Content (Join-Path $shareDir 'BUILD-INFO.txt')
    $installText = (Get-Content (Join-Path $PSScriptRoot $instructionsFile) -Raw).
        Replace('{{APK_NAME}}', $apkName).Replace('{{APP_VERSION}}', $appVersion)
    $installText | Set-Content (Join-Path $shareDir 'INSTALL.txt')
    Write-Host "Share this APK: $apkPath"
    Write-Host "Keep the private signing files for future updates: $signingDir"
} finally {
    Remove-Item Env:TUNOFY_SIGNING_PASSWORD -ErrorAction SilentlyContinue
    $env:NODE_ENV = $previousNodeEnv
    Pop-Location
}
