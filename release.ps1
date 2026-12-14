# Publish a GitHub release that running copies of FM Gomez will offer as an update.
# Needs a clean working tree and the GitHub CLI signed in with write access to the repository.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string] $Version,
    [string] $Notes = '',
    [string] $NotesFile = '',
    [switch] $Draft,
    [switch] $AllowBranch
)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$repo = 'JLHITS/FM-Gomez'
$tag = "v$Version"
# git and gh report progress on stderr. Windows PowerShell 5.1 turns that into a terminating
# error under Stop when output is redirected, so they run with Continue and are judged by exit code.
function Invoke-GomezNative([string]$operation, [scriptblock]$command) {
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $command } finally { $ErrorActionPreference = $saved }
    if ($LASTEXITCODE -ne 0) { throw "$operation failed ($LASTEXITCODE)" }
}

Push-Location $root
try {
    $branch = (git rev-parse --abbrev-ref HEAD).Trim()
    if ($branch -ne 'main' -and !$AllowBranch) { throw "Releases are published from main (this is $branch). Pass -AllowBranch to override." }
    if (git status --porcelain) { throw 'Commit or stash your changes before releasing.' }
    if (git tag --list $tag) { throw "$tag already exists." }

    # 1. Version
    $csproj = Join-Path $root 'src\FM Gomez.csproj'
    $text = [IO.File]::ReadAllText($csproj)
    $bumped = [regex]::Replace($text, '<Version>[^<]*</Version>', "<Version>$Version</Version>")
    if ($bumped -ne $text) { [IO.File]::WriteAllText($csproj, $bumped, (New-Object Text.UTF8Encoding $false)) }

    # 2. Build and test
    & (Join-Path $root 'build.ps1') -Test
    $exe = Join-Path $root 'work\release\FM Gomez.exe'
    $built = (Get-Item -LiteralPath $exe).VersionInfo.ProductVersion
    if (!$built.StartsWith($Version)) { throw "The build reports version $built, expected $Version." }

    # 3. Release files: the updater takes the .exe asset and checks it against the .sha256 (or GitHub's digest).
    $dist = Join-Path $root 'work\dist'
    if (Test-Path -LiteralPath $dist) { Remove-Item -LiteralPath $dist -Recurse -Force }
    New-Item -ItemType Directory -Path $dist | Out-Null
    $asset = Join-Path $dist 'FM-Gomez.exe'
    Copy-Item -LiteralPath $exe -Destination $asset
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $asset).Hash.ToLowerInvariant()
    [IO.File]::WriteAllText("$asset.sha256", "$hash  FM-Gomez.exe`n", (New-Object Text.UTF8Encoding $false))

    # 4. Commit, tag and push
    if ($bumped -ne $text) {
        Invoke-GomezNative 'Staging the version' { git add -- 'src/FM Gomez.csproj' }
        Invoke-GomezNative 'Version commit' { git commit -m "Release $tag" }
    }
    Invoke-GomezNative 'Tagging' { git tag -a $tag -m "FM Gomez $Version" }
    Invoke-GomezNative 'Pushing the branch' { git push origin $branch }
    Invoke-GomezNative 'Pushing the tag' { git push origin "refs/tags/$tag" }

    # 5. Publish
    $ghArgs = @('release', 'create', $tag, $asset, "$asset.sha256", '--repo', $repo, '--title', "FM Gomez $Version", '--verify-tag')
    if ($NotesFile) { $ghArgs += @('--notes-file', $NotesFile) }
    elseif ($Notes) { $ghArgs += @('--notes', $Notes) }
    else { $ghArgs += '--generate-notes' }
    if ($Draft) { $ghArgs += '--draft' }
    Invoke-GomezNative 'Creating the GitHub release' { & gh @ghArgs }
    Write-Host "Published $tag  sha256 $hash"
}
finally { Pop-Location }
