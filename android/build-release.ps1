$ErrorActionPreference = 'Stop'

function Read-SigningPassword {
    param([string]$Prompt)

    $securePassword = Read-Host -Prompt $Prompt -AsSecureString
    if ($securePassword.Length -eq 0) {
        throw 'Signing passwords cannot be empty.'
    }

    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    try {
        [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
}

function Test-ConfiguredProperty {
    param(
        [string]$Content,
        [string]$Name
    )

    $pattern = '(?m)^\s*' + [regex]::Escape($Name) + '\s*[=:]\s*(.*?)\s*$'
    $match = [regex]::Match($Content, $pattern)
    return $match.Success -and -not [string]::IsNullOrWhiteSpace($match.Groups[1].Value)
}

$passwordVariableNames = @(
    'MY_APP_RELEASE_STORE_PASSWORD',
    'MY_APP_RELEASE_KEY_PASSWORD'
)
$originalPasswords = @{}
foreach ($name in $passwordVariableNames) {
    $originalPasswords[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}

try {
    $propertiesFile = Join-Path $PSScriptRoot 'keystore.properties'
    $propertiesContent = ''
    if (Test-Path -LiteralPath $propertiesFile) {
        $propertiesContent = Get-Content -LiteralPath $propertiesFile -Raw
        if ($propertiesContent -match '(?m)^\s*MY_APP_RELEASE_STORE_PASSWORD\s*=\s*CHANGE_ME\s*$' -or
            $propertiesContent -match '(?m)^\s*MY_APP_RELEASE_KEY_PASSWORD\s*=\s*CHANGE_ME\s*$') {
            throw 'Replace the CHANGE_ME values in android/keystore.properties before building.'
        }
    }

    if ([string]::IsNullOrWhiteSpace($env:MY_APP_RELEASE_STORE_PASSWORD) -and
        -not (Test-ConfiguredProperty $propertiesContent 'MY_APP_RELEASE_STORE_PASSWORD')) {
        $env:MY_APP_RELEASE_STORE_PASSWORD = Read-SigningPassword 'Keystore password'
    }
    if ([string]::IsNullOrWhiteSpace($env:MY_APP_RELEASE_KEY_PASSWORD) -and
        -not (Test-ConfiguredProperty $propertiesContent 'MY_APP_RELEASE_KEY_PASSWORD')) {
        $env:MY_APP_RELEASE_KEY_PASSWORD = Read-SigningPassword 'Key password'
    }

    $projectRoot = Split-Path -Parent $PSScriptRoot
    Push-Location $projectRoot
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) {
            throw 'Web asset build failed.'
        }

        npx cap sync android
        if ($LASTEXITCODE -ne 0) {
            throw 'Capacitor Android sync failed.'
        }
    } finally {
        Pop-Location
    }

    Push-Location $PSScriptRoot
    try {
        & .\gradlew.bat --no-daemon assembleRelease
        if ($LASTEXITCODE -ne 0) {
            throw 'Gradle release build failed.'
        }
    } finally {
        Pop-Location
    }

    $apkPath = Join-Path $PSScriptRoot 'app\build\outputs\apk\release\app-release.apk'
    if (-not (Test-Path -LiteralPath $apkPath)) {
        throw 'Gradle did not produce the expected release APK.'
    }

    $sdkRoots = @($env:ANDROID_SDK_ROOT, $env:ANDROID_HOME)
    if ($env:LOCALAPPDATA) {
        $sdkRoots += Join-Path $env:LOCALAPPDATA 'Android\Sdk'
    }

    $apksignerPath = $null
    foreach ($sdkRoot in ($sdkRoots | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique)) {
        $buildToolsPath = Join-Path $sdkRoot 'build-tools'
        if (Test-Path -LiteralPath $buildToolsPath) {
            $apksigner = Get-ChildItem -LiteralPath $buildToolsPath -Filter apksigner.bat -Recurse -ErrorAction SilentlyContinue |
                Sort-Object { [version]($_.Directory.Name -replace '-.*$', '') } -Descending |
                Select-Object -First 1
            if ($apksigner) {
                $apksignerPath = $apksigner.FullName
                break
            }
        }
    }

    if (-not $apksignerPath) {
        throw 'Could not locate Android SDK apksigner to verify the release APK.'
    }

    & $apksignerPath verify $apkPath
    if ($LASTEXITCODE -ne 0) {
        throw 'The release APK signature verification failed.'
    }

    Write-Host "Signed APK ready: $apkPath"
} finally {
    foreach ($name in $passwordVariableNames) {
        [Environment]::SetEnvironmentVariable($name, $originalPasswords[$name], 'Process')
    }
}
