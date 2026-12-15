# 指定ポートを LISTEN しているプロセスを停止して、ポートを空ける。
# 使い方: powershell -NoProfile -ExecutionPolicy Bypass -File free-port.ps1 8080
param([Parameter(Mandatory = $true)][int]$Port)

# 停止してよいのは開発サーバーのポートだけ。5432(DB の Docker)などは拒否する
$allowed = @(8080, 5173)
if ($Port -notin $allowed) {
  Write-Error "port ${Port}: refused (allowed: $($allowed -join ', '))"; exit 2
}

$pids = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique

if (-not $pids) { Write-Output "port ${Port}: free"; exit 0 }

foreach ($p in $pids) {
  $proc = Get-Process -Id $p -ErrorAction SilentlyContinue
  Write-Output "port ${Port}: stopping PID $p ($($proc.ProcessName))"
  Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 1
if (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue) {
  Write-Error "port ${Port}: still in use"; exit 1
}
Write-Output "port ${Port}: freed"
