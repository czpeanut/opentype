# OpenType 安裝程式（只寫入目前使用者，不需要系統管理員）
$ErrorActionPreference = 'Stop'
$id  = '7c0d1b5e-52b6-4c1e-9f0a-3d8e6a41b27f'
$src = $PSScriptRoot
$dir = Join-Path $env:LOCALAPPDATA 'OpenTypeWord'
$key = 'HKCU:\Software\Microsoft\Office\16.0\WEF\Developer'
try {
  foreach ($f in 'manifest.xml', 'Start-OpenType.docx', 'fonts\latinmodern-math.otf') {
    if (-not (Test-Path (Join-Path $src $f))) { throw "找不到 $f。請先把整個資料夾解壓縮，再執行安裝檔。" }
  }
  while (Get-Process WINWORD -ErrorAction SilentlyContinue) { Read-Host '請先存檔並關掉所有 Word 視窗，再按 Enter 繼續' | Out-Null }

  Write-Host '1/3 安裝 KaTeX 字型'
  $fonts = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'
  New-Item -ItemType Directory -Force $fonts, $dir | Out-Null
  $font = Join-Path $fonts 'latinmodern-math.otf'
  if (-not (Test-Path $font)) { Copy-Item (Join-Path $src 'fonts\latinmodern-math.otf') $font }
  $fk = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
  if (-not (Test-Path $fk)) { New-Item -Path $fk -Force | Out-Null }
  New-ItemProperty -Path $fk -Name 'Latin Modern Math (OpenType)' -Value $font -PropertyType String -Force | Out-Null
  Add-Type -Namespace Win32 -Name Gdi -MemberDefinition '[System.Runtime.InteropServices.DllImport("gdi32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] public static extern int AddFontResourceW(string f);'
  [Win32.Gdi]::AddFontResourceW($font) | Out-Null

  Write-Host '2/3 登記插件'
  Copy-Item (Join-Path $src 'manifest.xml') (Join-Path $dir 'manifest.xml') -Force
  if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
  New-ItemProperty -Path $key -Name $id -Value (Join-Path $dir 'manifest.xml') -PropertyType String -Force | Out-Null
  New-ItemProperty -Path $key -Name 'RefreshAddins' -Value 1 -PropertyType DWord -Force | Out-Null

  # 舊 MathType 的 Word 範本會在啟動時跳錯誤並卡住 Word；問過才移走，可用 restore-mathtype.bat 放回
  $start = @(Join-Path $env:APPDATA 'Microsoft\Word\STARTUP')
  $exe = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\Winword.exe' -ErrorAction SilentlyContinue).Path
  if ($exe) { $start += Join-Path $exe 'STARTUP' }
  $old = @($start | Where-Object { Test-Path $_ } | ForEach-Object { Get-ChildItem $_ -File } | Where-Object { $_.Name -match '^(MathType.*\.dot[xm]?|MathPage\.wll)$' })
  if ($old.Count) {
    Write-Host ''
    Write-Host '偵測到 MathType 的 Word 工具列。如果開 Word 會跳出 MathType 錯誤，建議停用。'
    Write-Host 'MathType 程式本身和舊文件裡的算式都不受影響。'
    if ((Read-Host '要停用 MathType 工具列嗎？(Y/N)') -match '^[Yy]') {
      $bak = Join-Path $dir 'mathtype-backup'; New-Item -ItemType Directory -Force $bak | Out-Null
      $list = Join-Path $bak 'restore.csv'
      $old | Select-Object Name, DirectoryName | Export-Csv $list -NoTypeInformation -Encoding UTF8 -Append
      $admin = @()
      foreach ($f in $old) { try { Move-Item $f.FullName (Join-Path $bak $f.Name) -Force } catch { $admin += $f } }
      if ($admin.Count) { # 裝在 Program Files 的檔案要系統管理員同意才能移
        $cmd = ($admin | ForEach-Object { 'move /y "{0}" "{1}\"' -f $_.FullName, $bak }) -join ' & '
        try { Start-Process cmd.exe -ArgumentList "/c $cmd" -Verb RunAs -Wait } catch { }
      }
      if (@($old | Where-Object { Test-Path $_.FullName }).Count) { Write-Host '沒有取得權限，MathType 工具列維持原樣。' -ForegroundColor Yellow } else { Write-Host '已停用。' }
    }
  }

  Write-Host '3/3 打開 Word'
  $doc = Join-Path $dir 'Start-OpenType.docx'
  Copy-Item (Join-Path $src 'Start-OpenType.docx') $doc -Force
  Start-Process $doc
  Write-Host ''
  Write-Host '安裝完成。Word 右側會出現 OpenType；若詢問是否信任或啟用編輯，請按同意。' -ForegroundColor Green
} catch {
  Write-Host ''
  Write-Host ('安裝沒有完成：' + $_.Exception.Message) -ForegroundColor Red
}
Read-Host '按 Enter 關閉' | Out-Null
