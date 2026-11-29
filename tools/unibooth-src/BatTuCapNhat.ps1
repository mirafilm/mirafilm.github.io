# MIRAFILM UNIBOOTH (CN3) - BAT TU CAP NHAT (chay 1 lan tren moi may, sau khi da cai MirafilmTools bang CaiDat.bat)
# - Chep Update.ps1 vao C:\MirafilmTools, tao loi tat "Mirafilm cap nhat" trong Startup (chay an moi lan bat may)
# - Cap nhat ngay 1 lan. Khong dung vao config.json (giu so ngay luu anh, may in... rieng tung may).
$ErrorActionPreference = 'Stop'
$Dest = 'C:\MirafilmTools'
if (-not (Test-Path (Join-Path $Dest 'BoothTools.ps1'))) { throw 'Chua thay C:\MirafilmTools\BoothTools.ps1 - cai bo cong cu bang CaiDat.bat truoc.' }
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Update.ps1') -Destination (Join-Path $Dest 'Update.ps1') -Force
$cfgPath = Join-Path $Dest 'config.json'
if (Test-Path $cfgPath) {
  $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $cfg.PSObject.Properties['UpdateBase']) { $cfg | Add-Member -NotePropertyName UpdateBase -NotePropertyValue 'https://mirafilm.vn/tools/unibooth/' }
  ($cfg | ConvertTo-Json -Depth 6) | Set-Content -Path $cfgPath -Encoding UTF8
}
$ps = "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe"
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'Mirafilm cap nhat.lnk'))
$lnk.TargetPath = $ps
$lnk.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $Dest 'Update.ps1') + '"'
$lnk.WorkingDirectory = $Dest; $lnk.WindowStyle = 7; $lnk.Save()
& $ps -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dest 'Update.ps1')
Write-Host 'Xong: may se tu cap nhat bo cong cu moi lan bat may. Nhat ky: C:\MirafilmTools\logs\cap-nhat.log'
