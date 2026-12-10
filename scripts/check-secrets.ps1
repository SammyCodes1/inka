$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$repo = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $repo

$tracked = @(git ls-files)
if ($tracked.Count -eq 0) {
  Write-Output "No tracked files."
  exit 0
}

$skipExt = @(
  ".ico", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".woff", ".woff2", ".pdf"
)

$skPattern = [regex]::new('(?<![A-Za-z0-9])sk-[A-Za-z0-9][A-Za-z0-9_-]{19,}')
$googleSecret = [regex]::new('GOCSP' + 'X-[A-Za-z0-9_-]+')
$postgresUrl = [regex]::new('(?i)postgres(?:ql)?://[^:\s''"]+:(?<password>[^@\s''"]+)@')
$authSecret = [regex]::new('(?im)^[^\S\r\n]*AUTH_SECRET[^\S\r\n]*=[^\S\r\n]*[''"]?(?<value>[^\s''"#]+)')

$placeholderPasswords = @(
  "password",
  "your-password",
  "your_password",
  "changeme",
  "placeholder",
  "example",
  "secret"
)

function Test-PlaceholderSecret([string]$value) {
  $lower = $value.ToLowerInvariant()
  if ($lower.StartsWith("replace")) { return $true }
  if ($lower.StartsWith("your-")) { return $true }
  if ($lower.StartsWith("your_")) { return $true }
  if ($lower.Contains("openssl")) { return $true }
  if ($lower.Contains("placeholder")) { return $true }
  if ($lower.Contains("changeme")) { return $true }
  if ($lower.Contains("example")) { return $true }
  if ($lower.Contains("todo")) { return $true }
  return $false
}

$failures = New-Object System.Collections.Generic.List[string]

foreach ($relative in $tracked) {
  $ext = [System.IO.Path]::GetExtension($relative).ToLowerInvariant()
  if ($skipExt -contains $ext) {
    continue
  }
  $path = Join-Path $repo $relative
  if (-not (Test-Path -LiteralPath $path)) {
    continue
  }
  $text = Get-Content -LiteralPath $path -Raw -ErrorAction SilentlyContinue
  if (-not $text) {
    continue
  }

  if ($skPattern.IsMatch($text)) {
    $failures.Add("${relative}: sk- style key")
  }
  if ($googleSecret.IsMatch($text)) {
    $failures.Add("${relative}: Google OAuth client secret")
  }
  foreach ($match in $postgresUrl.Matches($text)) {
    $password = $match.Groups["password"].Value
    $allowed = $false
    foreach ($placeholder in $placeholderPasswords) {
      if ($password.ToLowerInvariant() -eq $placeholder) {
        $allowed = $true
      }
    }
    if (-not $allowed) {
      $failures.Add("${relative}: postgres URL with a password")
    }
  }
  foreach ($match in $authSecret.Matches($text)) {
    $value = $match.Groups["value"].Value
    $randomLooking = $value.Length -ge 16 -and $value -match '^[A-Za-z0-9+/=_-]+$'
    if ($randomLooking -and -not (Test-PlaceholderSecret $value)) {
      $failures.Add("${relative}: AUTH_SECRET assignment")
    }
  }
}

if ($failures.Count -gt 0) {
  Write-Output "Tracked files contain secrets:"
  foreach ($failure in $failures) {
    Write-Output "  $failure"
  }
  exit 1
}

Write-Output "No secrets in tracked files."
exit 0
