# Build without replacing the copy a user may have open.
[CmdletBinding()]
param([switch] $Test, [switch] $CareerTest)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$workDir = Join-Path $root 'work'
$project = Join-Path $root 'src\FM Gomez.csproj'
$localSdk = Join-Path $workDir 'sdk\dotnet.exe'
$release = Join-Path $workDir 'release'
$dotnet = if (Test-Path -LiteralPath $localSdk) { $localSdk } else { (Get-Command dotnet.exe).Source }
function Assert-GomezSuccess([string]$operation) {
    if ($LASTEXITCODE -ne 0) { throw "$operation failed ($LASTEXITCODE)" }
}
$before = @{}
foreach ($key in 'DOTNET_CLI_HOME','NUGET_PACKAGES','DOTNET_CLI_TELEMETRY_OPTOUT','DOTNET_NOLOGO','NODE_PATH') {
    $before[$key] = [Environment]::GetEnvironmentVariable($key,'Process')
}
try {
    $env:DOTNET_CLI_HOME = Join-Path $workDir 'home'
    $env:NUGET_PACKAGES = Join-Path $workDir 'packages'
    $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
    $env:DOTNET_NOLOGO = '1'
    & $dotnet restore $project --locked-mode --source 'https://api.nuget.org/v3/index.json'
    Assert-GomezSuccess 'Dependency restore'
    & $dotnet publish $project --no-restore -c Release -o $release -p:UseSharedCompilation=false
    Assert-GomezSuccess 'Release build'
    if ($Test) {
        $testDir = Join-Path $workDir 'test'
        if (!(Test-Path -LiteralPath (Join-Path $testDir 'node_modules\jsdom\package.json'))) {
            & npm.cmd install --ignore-scripts --no-audit --no-fund --prefix $testDir jsdom@26.1.0
            Assert-GomezSuccess 'Test dependency setup'
        }
        $env:NODE_PATH = Join-Path $testDir 'node_modules'
        & node.exe (Join-Path $root 'tests\engine.cjs')
        Assert-GomezSuccess 'Engine tests'
        & node.exe (Join-Path $root 'tests\ui.cjs')
        Assert-GomezSuccess 'UI tests'
    }
    if ($CareerTest) {
        & node.exe (Join-Path $root 'tests\career.cjs')
        Assert-GomezSuccess 'Snapshot tests'
    }
    Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $release 'FM Gomez.exe')
}
finally {
    foreach ($key in $before.Keys) { [Environment]::SetEnvironmentVariable($key,$before[$key],'Process') }
}
