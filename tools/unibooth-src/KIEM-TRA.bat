@echo off
rem KIEM TRA - chi doc, khong xoa/khong in/khong tat may.
set "T=C:\MirafilmTools\BoothTools.ps1"
if not exist "%T%" set "T=%~dp0BoothTools.ps1"
echo Dang kiem tra may, vui long cho 1-2 phut...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%T%" -Action KiemTra -Silent
for %%F in ("%T%") do set "D=%%~dpF"
echo XONG. Bao cao: %D%logs\kiem-tra.txt
start "" notepad "%D%logs\kiem-tra.txt"
timeout /t 5 >nul
