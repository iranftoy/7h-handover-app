param(
  [string]$Server = "iranftoy@43.138.154.7",
  [string]$RemoteDir = "/srv/containers/7h-docs"
)

$ErrorActionPreference = "Stop"
$stamp = Get-Date -Format "yyyyMMddHHmmss"
$archive = Join-Path $env:TEMP "7h-docs-$stamp.tgz"

Write-Host "==> packaging source"
tar -czf $archive `
  --exclude=node_modules `
  --exclude=.next `
  --exclude=.git `
  --exclude=data `
  --exclude=.env `
  --exclude=.env.local `
  --exclude=.shots `
  --exclude=.remote-inspect.sh `
  --exclude='*.tsbuildinfo' `
  .
if ($LASTEXITCODE -ne 0) { throw "tar failed" }

Write-Host "==> uploading to $Server"
scp $archive "${Server}:/tmp/7h-docs-$stamp.tgz"
if ($LASTEXITCODE -ne 0) { throw "scp failed" }

$remote = @"
set -e
mkdir -p '$RemoteDir'
rm -rf '/tmp/7h-docs-$stamp'
mkdir -p '/tmp/7h-docs-$stamp'
tar -xzf '/tmp/7h-docs-$stamp.tgz' -C '/tmp/7h-docs-$stamp' --no-same-owner
rm -rf '$RemoteDir/src' '$RemoteDir/prisma' '$RemoteDir/public' '$RemoteDir/docker' '$RemoteDir/scripts' '$RemoteDir/.next'
cp -a '/tmp/7h-docs-$stamp/.' '$RemoteDir/'
rm -rf '/tmp/7h-docs-$stamp' '/tmp/7h-docs-$stamp.tgz'
cd '$RemoteDir'
if [ ! -f .env ]; then echo 'ERROR: $RemoteDir/.env is missing' >&2; exit 1; fi
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
"@

Write-Host "==> extracting and rebuilding on server"
ssh $Server $remote
if ($LASTEXITCODE -ne 0) { throw "remote deploy failed" }

Remove-Item -LiteralPath $archive -Force -ErrorAction SilentlyContinue
Write-Host "==> done: https://docs.7hmakers.com"
