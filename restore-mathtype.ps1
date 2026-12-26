# 把停用的 MathType 工具列放回原位
$bak = Join-Path $env:LOCALAPPDATA 'OpenTypeWord\mathtype-backup'
$list = Join-Path $bak 'restore.csv'
if (-not (Test-Path $list)) { Write-Host '沒有停用過 MathType，不需要還原。'; Read-Host '按 Enter 關閉' | Out-Null; exit }
while (Get-Process WINWORD -ErrorAction SilentlyContinue) { Read-Host '請先關掉 Word，再按 Enter' | Out-Null }
$admin = @()
foreach ($r in Import-Csv $list) {
  $from = Join-Path $bak $r.Name
  if (Test-Path $from) { try { Move-Item $from $r.DirectoryName -Force -ErrorAction Stop } catch { $admin += $r } }
}
if ($admin.Count) {
  $cmd = ($admin | ForEach-Object { 'move /y "{0}" "{1}\"' -f (Join-Path $bak $_.Name), $_.DirectoryName }) -join ' & '
  try { Start-Process cmd.exe -ArgumentList "/c $cmd" -Verb RunAs -Wait } catch { }
}
if (@(Get-ChildItem $bak -File | Where-Object { $_.Name -ne 'restore.csv' }).Count) { Write-Host '有檔案沒有放回，請再執行一次並同意權限。' } else { Remove-Item $list; Write-Host '已還原 MathType 工具列。' }
Read-Host '按 Enter 關閉' | Out-Null
