# =====================================================================
#  MIRAFILM - CONG CU MAY CHUP UNIBOOTH (CN3)
#  Chay:  powershell -ExecutionPolicy Bypass -File BoothTools.ps1 [-Action <ten>]
#  Action: Panel (mac dinh) | InLai | SuaFilter | SuaFilterRestart | DonBoNho | TatMay | KhoiDong | DongBoKhung
# =====================================================================
param([string]$Action = 'Panel', [switch]$NoGui, [switch]$DryRun, [switch]$Silent)

$ErrorActionPreference = 'Continue'
$Root    = $PSScriptRoot
$LogDir  = Join-Path $Root 'logs'
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

if (-not $NoGui) {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    [System.Windows.Forms.Application]::EnableVisualStyles()
}

# ---------------------------------------------------------------- log
function Write-Log([string]$msg) {
    $line = '[{0}] [{1}] {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $env:COMPUTERNAME, $msg
    Add-Content -Path (Join-Path $LogDir 'hoat-dong.log') -Value $line -Encoding UTF8
}

# ---------------------------------------------------------------- config
function Get-Config {
    $p = Join-Path $Root 'config.json'
    if (-not (Test-Path $p)) { return $null }
    $c = Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json
    $c.DocumentsAppFolder = [Environment]::ExpandEnvironmentVariables([string]$c.DocumentsAppFolder)
    return $c
}
$Cfg = Get-Config
if (-not $Cfg) {
    if (-not $NoGui) {
        [System.Windows.Forms.MessageBox]::Show("Chưa cài đặt. Hãy chạy file CaiDat.bat trước.", 'Mirafilm') | Out-Null
    }
    exit 1
}
$script:Dry = ([bool]$DryRun) -or ($Cfg.PSObject.Properties.Name -contains 'DryRun' -and [bool]$Cfg.DryRun)
$AppName    = [IO.Path]::GetFileNameWithoutExtension([string]$Cfg.AppExe)   # PhotoboothApp
$AppDir     = Split-Path ([string]$Cfg.AppExe) -Parent
$UniDir     = [string]$Cfg.UniboothDir
$ExcludeExt = @('.exe','.dll','.config','.json5','.db','.sqlite','.ini','.xml','.lnk','.ps1')

# =====================================================================
#  GIAO DIEN DUNG CHUNG
# =====================================================================
$FontBig   = $null; $FontMid = $null; $FontSmall = $null
if (-not $NoGui) {
    $FontBig   = New-Object System.Drawing.Font('Segoe UI', 16, [System.Drawing.FontStyle]::Bold)
    $FontMid   = New-Object System.Drawing.Font('Segoe UI', 12)
    $FontSmall = New-Object System.Drawing.Font('Segoe UI', 10)
}

function New-Owner {
    $o = New-Object System.Windows.Forms.Form
    $o.TopMost = $true; $o.ShowInTaskbar = $false; $o.StartPosition = 'CenterScreen'
    $o.Size = New-Object System.Drawing.Size(1, 1); $o.Opacity = 0
    $o.Show(); $o.Activate(); return $o
}
function Ask([string]$text, [string]$title = 'Mirafilm') {
    $o = New-Owner
    try {
        $r = [System.Windows.Forms.MessageBox]::Show($o, $text, $title,
                [System.Windows.Forms.MessageBoxButtons]::YesNo,
                [System.Windows.Forms.MessageBoxIcon]::Question,
                [System.Windows.Forms.MessageBoxDefaultButton]::Button2)
    } finally { $o.Close(); $o.Dispose() }
    return ($r -eq [System.Windows.Forms.DialogResult]::Yes)
}
function Say([string]$text, [string]$title = 'Mirafilm') {
    $o = New-Owner
    try {
        [System.Windows.Forms.MessageBox]::Show($o, $text, $title,
            [System.Windows.Forms.MessageBoxButtons]::OK,
            [System.Windows.Forms.MessageBoxIcon]::Information) | Out-Null
    } finally { $o.Close(); $o.Dispose() }
}

# Cua so "Dang xu ly..." luon nam tren cung
$script:Prog = $null
function Show-Progress([string]$title) {
    if ($NoGui) { return }
    $f = New-Object System.Windows.Forms.Form
    $f.Text = 'Mirafilm'; $f.Size = New-Object System.Drawing.Size(640, 230)
    $f.StartPosition = 'CenterScreen'; $f.TopMost = $true; $f.ControlBox = $false
    $f.FormBorderStyle = 'FixedDialog'; $f.BackColor = [System.Drawing.Color]::White
    $t = New-Object System.Windows.Forms.Label
    $t.Text = $title; $t.Font = $FontBig; $t.AutoSize = $false
    $t.SetBounds(20, 15, 590, 45); $t.ForeColor = [System.Drawing.Color]::FromArgb(40, 40, 40)
    $l = New-Object System.Windows.Forms.Label
    $l.Font = $FontMid; $l.AutoSize = $false; $l.SetBounds(20, 70, 590, 100)
    $l.Text = 'Vui lòng chờ, KHÔNG tắt cửa sổ này...'
    $f.Controls.AddRange(@($t, $l))
    $f.Show(); [System.Windows.Forms.Application]::DoEvents()
    $script:Prog = @{ Form = $f; Label = $l }
}
function Step([string]$text) {
    Write-Log "  - $text"
    if ($script:Prog) { $script:Prog.Label.Text = $text; [System.Windows.Forms.Application]::DoEvents() }
}
function Close-Progress { if ($script:Prog) { $script:Prog.Form.Close(); $script:Prog = $null } }
function Wait-Ui([double]$sec) {
    $end = (Get-Date).AddSeconds($sec)
    while ((Get-Date) -lt $end) {
        Start-Sleep -Milliseconds 200
        if ($script:Prog) { [System.Windows.Forms.Application]::DoEvents() }
    }
}

# =====================================================================
#  CAC THAO TAC CO BAN
# =====================================================================
function Stop-Procs([string[]]$names) {
    if ($script:Dry) {
        foreach ($n in $names) { $ps = Get-Process -Name $n -ErrorAction SilentlyContinue; Write-Log ("[THU] Se tat $n : " + $(if ($ps) { "dang chay $($ps.Count) tien trinh" } else { 'khong chay' })) }
        Wait-Ui 1; return
    }
    foreach ($n in $names) {
        $ps = Get-Process -Name $n -ErrorAction SilentlyContinue
        if ($ps) { Write-Log "Tat tien trinh $n ($($ps.Count))"; $ps | Stop-Process -Force -ErrorAction SilentlyContinue }
    }
    $deadline = (Get-Date).AddSeconds(20)
    while ((Get-Date) -lt $deadline -and (Get-Process -Name $names -ErrorAction SilentlyContinue)) { Wait-Ui 0.5 }
}

function Clear-Temp {
    $t = [IO.Path]::GetTempPath().TrimEnd('\','/')
    # Rao chan: chi xoa khi duong dan dung la thu muc Temp cua user
    if ($t.Length -lt 8 -or ($t -notmatch '[\\/]Temp$' -and $t -notmatch '[\\/]tmp$')) {
        Write-Log "BO QUA xoa temp: duong dan la '$t'"; return 0
    }
    if ($script:Dry) {
        $c = @(Get-ChildItem -LiteralPath $t -Force -ErrorAction SilentlyContinue).Count
        Write-Log "[THU] Se xoa $c muc trong %temp% ($t)"; return $c
    }
    $n = 0
    Get-ChildItem -LiteralPath $t -Force -ErrorAction SilentlyContinue | ForEach-Object {
        try { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction Stop; $n++ } catch { }  # file dang dung = Skip
    }
    Write-Log "Da xoa $n muc trong %temp%"
    return $n
}

function Start-PhotoshopAndWait {
    $exe = [string]$Cfg.PhotoshopExe
    if (-not (Test-Path $exe)) { Write-Log "Khong thay Photoshop: $exe"; return $false }
    if ($script:Dry) { Write-Log "[THU] Se mo Photoshop: $exe va cho san sang"; Wait-Ui 2; return $true }
    Start-Process -FilePath $exe
    $max = [int]$Cfg.PhotoshopWaitSeconds; if ($max -lt 30) { $max = 120 }
    $start = Get-Date; $calm = 0; $sawWin = $false
    while (((Get-Date) - $start).TotalSeconds -lt $max) {
        $sec = [int]((Get-Date) - $start).TotalSeconds
        $procs = @(Get-Process -Name 'Photoshop' -ErrorAction SilentlyContinue)
        if ($procs.Count -eq 0) { Step "Đang mở Photoshop... ($sec giây)"; Wait-Ui 1; continue }
        if ($procs | Where-Object { $_.MainWindowHandle -ne 0 }) { $sawWin = $true }
        # Do CPU cua Photoshop trong 2 giay: nghi lien tuc 3 lan (~6 giay) = da nap xong
        $c1 = 0.0; foreach ($p in $procs) { try { $c1 += $p.TotalProcessorTime.TotalSeconds } catch { } }
        Wait-Ui 2
        $c2 = 0.0; foreach ($p in @(Get-Process -Name 'Photoshop' -ErrorAction SilentlyContinue)) { try { $c2 += $p.TotalProcessorTime.TotalSeconds } catch { } }
        $load = ($c2 - $c1) / 2 / [Environment]::ProcessorCount
        if ($load -lt 0.03 -and $sec -ge 8) { $calm++ } else { $calm = 0 }
        Step ("Photoshop đang nạp... ($sec giây)" + $(if ($calm -gt 0) { " - sắp xong" } else { '' }))
        if ($calm -ge 3) {
            Wait-Ui 2
            Write-Log ("Photoshop san sang sau {0} giay (thay cua so: {1})" -f [int]((Get-Date) - $start).TotalSeconds, $sawWin)
            return $true
        }
    }
    Write-Log "Photoshop chua on dinh sau $max giay - van tiep tuc"
    return $true
}

function Start-BoothApp {
    if ($script:Dry) { Write-Log "[THU] Se mo app: $($Cfg.AppExe)"; return }
    if (Get-Process -Name $AppName -ErrorAction SilentlyContinue) { return }
    Start-Process -FilePath ([string]$Cfg.AppExe) -WorkingDirectory $AppDir
    Write-Log "Da mo $AppName"
}

function Test-SessionBusy {
    # Co file anh moi trong 2 phut gan nhat = co the dang co khach chup
    $since = (Get-Date).AddMinutes(-2)
    foreach ($d in @((Join-Path $UniDir 'Originals'), [string]$Cfg.DocumentsAppFolder)) {
        if (-not (Test-Path $d)) { continue }
        $hit = Get-ChildItem -LiteralPath $d -Recurse -File -ErrorAction SilentlyContinue |
               Where-Object { $_.LastWriteTime -gt $since } | Select-Object -First 1
        if ($hit) { return $true }
    }
    return $false
}

function Get-FreeGB {
    try {
        $drv = [IO.Path]::GetPathRoot($UniDir)
        $d = New-Object IO.DriveInfo($drv)
        return [math]::Round($d.AvailableFreeSpace / 1GB, 1)
    } catch { return -1 }
}

# ---------------------------------------------------------------- don bo nho
function Get-CleanupTargets {
    $list = @()
    foreach ($name in $Cfg.MediaFolders) {
        $p = Join-Path $UniDir $name
        if (Test-Path -LiteralPath $p -PathType Container) { $list += (Get-Item -LiteralPath $p).FullName }
    }
    $docs = [string]$Cfg.DocumentsAppFolder
    if ($docs -and (Test-Path -LiteralPath $docs -PathType Container)) {
        $list += Get-ChildItem -LiteralPath $docs -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
    }
    # Anh ket qua cua droplet Photoshop (color1..4.exe luu vao day, Unibooth khong tu xoa) - them 01/12/2026
    $dropDir = Join-Path $AppDir 'Droplet'
    $dropCap = Join-Path $dropDir 'capture'
    if (Test-Path -LiteralPath $dropCap -PathType Container) { $list += (Get-Item -LiteralPath $dropCap).FullName }
    # Rao chan: chi nhan thu muc nam BEN TRONG Unibooth, Documents\PhotoboothApp hoac <app>\Droplet
    $roots = @((Get-Item -LiteralPath $UniDir -ErrorAction SilentlyContinue).FullName, $docs, (Get-Item -LiteralPath $dropDir -ErrorAction SilentlyContinue).FullName) | Where-Object { $_ }
    return $list | Where-Object {
        $t = $_.TrimEnd('\','/')
        $ok = $false
        foreach ($r in $roots) { $rr = $r.TrimEnd('\','/'); if ($t.Length -gt $rr.Length -and $t.StartsWith($rr + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { $ok = $true } }
        $ok
    } | ForEach-Object -Begin { $seen = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase) } -Process {
        if ($seen.Add($_.TrimEnd('\','/'))) { $_ }
    }
}

function Get-OldFiles([int]$keepDays) {
    if ($keepDays -lt 1) { $keepDays = 1 }
    $cutoff = (Get-Date).Date.AddDays(-($keepDays - 1))   # giu lai hom nay + (keepDays-1) ngay truoc
    $files = foreach ($d in Get-CleanupTargets) {
        Get-ChildItem -LiteralPath $d -Recurse -File -Force -ErrorAction SilentlyContinue |
            Where-Object { $_.LastWriteTime -lt $cutoff -and ($ExcludeExt -notcontains $_.Extension.ToLower()) }
    }
    return @($files)
}

function Remove-OldFiles($files) {
    if ($script:Dry) {
        $gb = [math]::Round((($files | Measure-Object Length -Sum).Sum) / 1GB, 2)
        Write-Log "[THU] Se xoa $(@($files).Count) tep, $gb GB (KHONG xoa that)"
        $lst = Join-Path $LogDir 'chay-thu-se-xoa.txt'
        $files | ForEach-Object { '{0:yyyy-MM-dd HH:mm}  {1,12}  {2}' -f $_.LastWriteTime, $_.Length, $_.FullName } | Set-Content -Path $lst -Encoding UTF8
        return @{ Count = @($files).Count; GB = $gb }
    }
    $n = 0; [double]$bytes = 0; $i = 0
    foreach ($f in $files) {
        $i++
        if ($i % 200 -eq 0) { Step "Đang xoá... $i / $($files.Count) tệp" }
        try { $len = $f.Length; Remove-Item -LiteralPath $f.FullName -Force -ErrorAction Stop; $n++; $bytes += $len } catch { }
    }
    # Xoa thu muc rong (vd thu muc Video theo ngay) - khong xoa thu muc goc
    foreach ($d in Get-CleanupTargets) {
        Get-ChildItem -LiteralPath $d -Recurse -Directory -Force -ErrorAction SilentlyContinue |
            Sort-Object { $_.FullName.Length } -Descending |
            Where-Object { -not (Get-ChildItem -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue) } |
            ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue }
    }
    $gb = [math]::Round($bytes / 1GB, 2)
    Write-Log "Don bo nho: xoa $n tep, $gb GB"
    return @{ Count = $n; GB = $gb }
}

# =====================================================================
#  CAC NUT
# =====================================================================
function Invoke-SuaFilter([switch]$Restart) {
    $msg = "SỬA LỖI MẤT FILTER`n`nChỉ bấm khi KHÔNG có khách đang chụp.`n" +
           ($(if ($Restart) { "Máy sẽ tắt app + Photoshop, xoá bộ nhớ đệm rồi KHỞI ĐỘNG LẠI MÁY.`nSau khi bật lên, máy tự mở Photoshop trước rồi mới mở app (~3-4 phút)." }
             else { "Máy sẽ tắt app + Photoshop, xoá bộ nhớ đệm, mở Photoshop trước rồi tự mở lại app (~2 phút)." })) +
           "`n`nTiếp tục?"
    if (-not (Ask $msg)) { return }
    if (Test-SessionBusy) {
        if (-not (Ask "CẢNH BÁO: vừa có ảnh mới trong 2 phút qua - có thể khách đang chụp.`n`nVẫn tiếp tục?")) { return }
    }
    Write-Log ("=== SUA FILTER " + $(if ($Restart) { '(khoi dong lai may)' } else { '(nhanh)' }))
    Show-Progress 'Đang sửa lỗi filter...'
    Step 'Đang tắt app chụp và Photoshop...'
    Stop-Procs (@($AppName, 'Photoshop') + @($Cfg.DropletProcesses))
    Step 'Đang xoá bộ nhớ đệm (%temp%)...'
    Clear-Temp | Out-Null
    if ($Restart) {
        $startup = Join-Path ([Environment]::GetFolderPath('Startup')) 'Mirafilm Khoi dong booth.lnk'
        if (-not (Test-Path $startup) -and -not $script:Dry) {
            $cmd = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $Root 'BoothTools.ps1') + '" -Action KhoiDong'
            New-Item -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Force | Out-Null
            Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'MirafilmKhoiDong' -Value $cmd
        }
        Step 'Đang khởi động lại máy...'
        Write-Log 'Khoi dong lai may'
        Wait-Ui 2
        if ($script:Dry) { Close-Progress; Say "[CHẠY THỬ] Đến đây máy sẽ KHỞI ĐỘNG LẠI. Không làm gì thật."; return }
        shutdown.exe /r /t 5 /c "Mirafilm: khoi dong lai de sua loi filter"
        return
    }
    Step 'Đang đồng bộ khung ảnh...'
    try { Sync-KhungChung | Out-Null } catch { Write-Log "KHUNG CHUNG LOI: $($_.Exception.Message)" }   # mat mang thi bo qua, van mo app
    Step 'Đang mở Photoshop...'
    Start-PhotoshopAndWait | Out-Null
    Step 'Đang mở app chụp...'
    Start-BoothApp
    Wait-Ui 3
    Close-Progress
    Write-Log '=== SUA FILTER xong'
    if ($script:Dry) { Say "[CHẠY THỬ] Đã chạy hết các bước, KHÔNG tắt/mở gì thật.`nXem nhật ký: $LogDir\hoat-dong.log"; return }
    Say "XONG.`n`nHãy CHỤP THỬ 1 lượt để kiểm tra filter.`nNếu vẫn mất filter: bấm nút 'Vẫn lỗi? Sửa + khởi động lại máy'."
}


# =====================================================================
#  KHUNG ANH DUNG CHUNG (02/12/2026): thu muc Drive "Mirafilm – Khung booth" -> Unibooth\Frames
#  Tren Drive: "Tất cả máy\..." = moi may; "<TEN MAY>\..." (vd DESKTOP-2DMKH39) = chi may do.
#  Ben trong giu nguyen cau truc Frames cua Unibooth (Smallsize\Khungdoc\<ten khung>\template.xml + PNG).
#  Chi THEM / CAP NHAT file. File da tung dong bo ma bi bo khoi Drive -> chuyen sang Unibooth\Frames-cu (khong xoa).
#  Khung tu lam tay tren may (khong co tren Drive) giu nguyen.
# =====================================================================
$MayChuUrl = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec?api=1'
function Get-FramesDir {
    foreach ($d in @((Join-Path $UniDir 'Frames'), (Join-Path $AppDir 'Unibooth\Frames'))) { if ($d -and (Test-Path -LiteralPath $d)) { return $d } }
    return $null
}
function Sync-KhungChung {
    $fr = Get-FramesDir
    if (-not $fr) { Write-Log 'KHUNG CHUNG: khong thay thu muc Unibooth\Frames - bo qua'; return 'Không thấy thư mục Frames' }
    try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }
    $body = '{"fn":"btKhung","args":[]}'
    $r = Invoke-RestMethod -Uri $MayChuUrl -Method Post -Body ([Text.Encoding]::UTF8.GetBytes($body)) -ContentType 'text/plain; charset=utf-8' -TimeoutSec 60
    if (-not $r.ok) { throw "May chu: $($r.err)" }
    $may = $env:COMPUTERNAME
    $ds = @()
    foreach ($f in @($r.d.file)) {
        $p = [string]$f.p; $i = $p.IndexOf('/'); if ($i -lt 1) { continue }
        $nhom = $p.Substring(0, $i); $rel = $p.Substring($i + 1)
        if ($nhom -ne 'Tất cả máy' -and $nhom -ine $may) { continue }
        if ($rel -match '\.\.' -or $rel -match '^[\\/]') { continue }
        $ds += [pscustomobject]@{ rel = $rel; id = [string]$f.id; n = [long]$f.n; t = [long]$f.t }
    }
    $stf = Join-Path $LogDir 'khung-chung.json'
    $cu = @{}; if (Test-Path $stf) { (Get-Content $stf -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $cu[$_.Name] = [string]$_.Value } }
    $moi = @{}; $tai = 0; $loi = 0; $bo = 0
    foreach ($x in $ds) {
        $dst = Join-Path $fr ($x.rel -replace '/', '\')
        $dau = "$($x.id)|$($x.n)|$($x.t)"
        if ($cu.ContainsKey($x.rel) -and $cu[$x.rel] -eq $dau -and (Test-Path -LiteralPath $dst) -and ((Get-Item -LiteralPath $dst).Length -eq $x.n)) { $moi[$x.rel] = $dau; continue }
        try {
            New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
            $tam = "$dst.tam"
            Invoke-WebRequest -Uri ("https://drive.usercontent.google.com/download?export=download&confirm=t&id=" + $x.id) -OutFile $tam -UseBasicParsing -TimeoutSec 300
            if ((Get-Item -LiteralPath $tam).Length -ne $x.n) { Remove-Item -LiteralPath $tam -Force; throw "sai kich thuoc" }
            Move-Item -LiteralPath $tam -Destination $dst -Force
            $moi[$x.rel] = $dau; $tai++
        } catch { $loi++; Write-Log "KHUNG CHUNG: loi tai $($x.rel): $($_.Exception.Message)" }
    }
    # bo khoi Drive -> chuyen sang Frames-cu (chi file do bo nay da tung tai)
    $cuDir = Join-Path (Split-Path $fr -Parent) 'Frames-cu'
    foreach ($k in @($cu.Keys)) {
        if ($moi.ContainsKey($k) -or ($ds | Where-Object { $_.rel -eq $k })) { continue }
        $src = Join-Path $fr ($k -replace '/', '\')
        if (Test-Path -LiteralPath $src) {
            $d2 = Join-Path $cuDir ($k -replace '/', '\'); New-Item -ItemType Directory -Force -Path (Split-Path $d2 -Parent) | Out-Null
            Move-Item -LiteralPath $src -Destination $d2 -Force; $bo++
        }
    }
    Get-ChildItem -LiteralPath $fr -Directory -Recurse -ErrorAction SilentlyContinue | Sort-Object { $_.FullName.Length } -Descending | ForEach-Object {
        if (-not (Get-ChildItem -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue)) { Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue } }
    ($moi | ConvertTo-Json -Depth 2) | Set-Content -Path $stf -Encoding UTF8
    $msg = "KHUNG CHUNG: $(@($ds).Count) file cho may nay, tai $tai, chuyen $bo sang Frames-cu, loi $loi"
    Write-Log $msg
    return $msg
}
function Invoke-DongBoKhung {
    Show-Progress 'Đang đồng bộ khung ảnh...'
    Step 'Đang tải khung mới từ Drive...'
    $m = ''; try { $m = Sync-KhungChung } catch { $m = "Lỗi: $($_.Exception.Message)"; Write-Log "KHUNG CHUNG LOI: $($_.Exception.Message)" }
    Close-Progress
    if (-not $Silent) { Say "$m`n`nMở lại app chụp để thấy khung mới." }
}

function Invoke-KhoiDong {
    # Chay tu dong khi bat may: dam bao Photoshop mo XONG roi moi mo app
    Write-Log '=== KHOI DONG MAY'
    Show-Progress 'Đang khởi động máy chụp...'
    Step 'Chờ Windows ổn định (20 giây)...'
    Wait-Ui 20
    Step 'Đang chuẩn bị...'
    Stop-Procs (@($AppName, 'Photoshop') + @($Cfg.DropletProcesses))   # neu app tu bat truoc Photoshop thi tat di
    Clear-Temp | Out-Null
    Step 'Đang đồng bộ khung ảnh...'
    try { Sync-KhungChung | Out-Null } catch { Write-Log "KHUNG CHUNG LOI: $($_.Exception.Message)" }   # mat mang thi bo qua, van mo app
    Step 'Đang mở Photoshop...'
    Start-PhotoshopAndWait | Out-Null
    Step 'Đang mở app chụp...'
    Start-BoothApp
    Wait-Ui 3
    Close-Progress
    Write-Log '=== KHOI DONG xong'
}

function Invoke-DonBoNho {
    $keep = [int]$Cfg.KeepDays
    $free = Get-FreeGB
    Show-Progress 'Đang kiểm tra bộ nhớ...'
    Step 'Đang tìm file cũ...'
    $files = Get-OldFiles $keep
    Close-Progress
    if ($files.Count -eq 0) {
        $low = ($free -ge 0 -and $free -lt [double]$Cfg.MinFreeGB)
        if ($low -and (Ask "Không có file cũ hơn $keep ngày.`nNhưng ổ đĩa chỉ còn $free GB (dưới mức $($Cfg.MinFreeGB) GB).`n`nXoá thêm file cũ hơn 2 ngày (chỉ giữ hôm nay và hôm qua)?")) {
            $files = Get-OldFiles 2
            if ($files.Count -eq 0) { Say 'Không có gì để xoá thêm. Báo quản lý.'; return }
        } else {
            Say "Không có file nào cũ hơn $keep ngày.`nỔ đĩa còn trống: $free GB."; return
        }
    }
    $gb = [math]::Round((($files | Measure-Object Length -Sum).Sum) / 1GB, 2)
    if (-not (Ask "DỌN BỘ NHỚ`n`nSẽ xoá $($files.Count) file cũ (~$gb GB) trong các thư mục ảnh/video của Unibooth.`nẢnh của $keep ngày gần nhất được GIỮ LẠI để in lại / đối chiếu.`nỔ đĩa hiện còn trống: $free GB.`n`nTiếp tục?")) { return }
    if (Test-SessionBusy) {
        if (-not (Ask "CẢNH BÁO: có thể khách đang chụp. Vẫn tiếp tục?")) { return }
    }
    Show-Progress 'Đang dọn bộ nhớ...'
    $r = Remove-OldFiles $files
    Close-Progress
    if ($script:Dry) { Say "[CHẠY THỬ] KHÔNG xoá gì.`nNếu chạy thật sẽ xoá $($r.Count) file (~$($r.GB) GB).`nDanh sách: $LogDir\chay-thu-se-xoa.txt"; return }
    Say "XONG. Đã xoá $($r.Count) file (~$($r.GB) GB).`nỔ đĩa còn trống: $(Get-FreeGB) GB."
}

function Invoke-TatMay {
    if (-not (Ask "TẮT MÁY CUỐI NGÀY`n`nMáy sẽ: tắt app chụp + Photoshop, xoá bộ nhớ đệm, dọn ảnh/video cũ hơn $($Cfg.KeepDays) ngày, rồi TẮT MÁY.`n`nTiếp tục?")) { return }
    Write-Log '=== TAT MAY CUOI NGAY'
    Show-Progress 'Đang tắt máy cuối ngày...'
    Step 'Đang tắt app chụp và Photoshop...'
    Stop-Procs (@($AppName, 'Photoshop') + @($Cfg.DropletProcesses))
    Step 'Đang xoá bộ nhớ đệm (%temp%)...'
    Clear-Temp | Out-Null
    Step 'Đang dọn ảnh/video cũ...'
    $files = Get-OldFiles ([int]$Cfg.KeepDays)
    if ($files.Count -gt 0) { Remove-OldFiles $files | Out-Null }
    Write-Log "O dia con trong: $(Get-FreeGB) GB"
    Step 'Đang tắt máy...'
    Wait-Ui 2
    if ($script:Dry) { Close-Progress; Say "[CHẠY THỬ] Đến đây máy sẽ TẮT. Không làm gì thật.`nDanh sách file sẽ xoá: $LogDir\chay-thu-se-xoa.txt"; return }
    shutdown.exe /s /t 5 /c "Mirafilm: tat may cuoi ngay"
}

# ---------------------------------------------------------------- in lai
# Moi luot chup co 1 thu muc: Unibooth\Prints\<luot>\template_..._to_*.jpg (anh LON)
#                          hoac Unibooth\Prints\<luot>\template_..._nho_*.jpg (anh NHO)
# Ban in lai anh nho (2 dai, cat doi) nam o Unibooth\Printlai\<luot>\printlai_..._nho_*.jpg
$SessionRx = '_(\d{8})_(\d{6})_'

function Get-SessionTime([string]$name) {
    if ($name -match $SessionRx) {
        try { return [datetime]::ParseExact($Matches[1] + $Matches[2], 'yyyyMMddHHmmss', $null) } catch { }
    }
    return $null
}

function Get-ReprintItems([int]$max) {
    $prints  = Join-Path $UniDir ([string]$Cfg.PrintsFolder)
    $printlai = Join-Path $UniDir ([string]$Cfg.PrintlaiFolder)
    $imgExt = @('.jpg', '.jpeg', '.png')
    $sessions = @()
    foreach ($rootDir in @($prints, $printlai)) {
        if (Test-Path -LiteralPath $rootDir) {
            $sessions += Get-ChildItem -LiteralPath $rootDir -Directory -ErrorAction SilentlyContinue |
                         Where-Object { $_.Name -match $SessionRx -and $_.Name -notmatch ' - Copy' } | ForEach-Object { $_.Name }
        }
    }
    $sessions = $sessions | Sort-Object -Unique | Sort-Object { $t = Get-SessionTime $_; if ($t) { $t } else { [datetime]::MinValue } } -Descending | Select-Object -First $max
    foreach ($s in $sessions) {
        $pf = @(Get-ChildItem -LiteralPath (Join-Path $prints $s) -File -ErrorAction SilentlyContinue | Where-Object { $imgExt -contains $_.Extension.ToLower() })
        $lf = @(Get-ChildItem -LiteralPath (Join-Path $printlai $s) -File -ErrorAction SilentlyContinue | Where-Object { $imgExt -contains $_.Extension.ToLower() })
        $big = ($pf + $lf) | Where-Object { $_.Name -match '_to_' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        $sml = $lf | Where-Object { $_.Name -notmatch '_to_' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        $item = [ordered]@{ Session = $s; Time = (Get-SessionTime $s); Type = $null; File = $null; Printer = $null; Note = '' }
        if ($big) {
            $item.Type = 'Large'; $item.File = $big.FullName; $item.Printer = [string]$Cfg.PrinterLarge
        } elseif ($sml) {
            $item.Type = 'Small'; $item.File = $sml.FullName; $item.Printer = [string]$Cfg.PrinterSmall
        } else {
            $any = ($pf + $lf) | Select-Object -First 1
            if (-not $any) { continue }
            $item.Type = 'Unknown'; $item.File = $any.FullName; $item.Note = 'Không rõ loại ảnh - báo quản lý'
        }
        [pscustomobject]$item
    }
}

function Invoke-PrintImage([string]$Path, [string]$Printer, [int]$Copies) {
    $img = $null
    try {
        $test = New-Object System.Drawing.Printing.PrinterSettings
        $test.PrinterName = $Printer
        if (-not $test.IsValid) { throw "Không tìm thấy máy in '$Printer'" }
        if ($script:Dry) { Write-Log "[THU] Se in $Copies tam -> $Printer : $Path"; return $null }
        $bytes = [IO.File]::ReadAllBytes($Path)
        $ms = New-Object IO.MemoryStream(, $bytes)
        $img = [System.Drawing.Image]::FromStream($ms)
        $pd = New-Object System.Drawing.Printing.PrintDocument
        $pd.PrinterSettings.PrinterName = $Printer
        $pd.DocumentName = 'Mirafilm in lai - ' + [IO.Path]::GetFileName($Path)
        $pd.OriginAtMargins = $false
        $pd.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
        $paper = $pd.DefaultPageSettings.PaperSize
        $pd.DefaultPageSettings.Landscape = (($paper.Width -gt $paper.Height) -ne ($img.Width -gt $img.Height))
        $pd.PrintController = New-Object System.Drawing.Printing.StandardPrintController
        $script:PrintJob = @{ Img = $img; Left = $Copies }
        $pd.add_PrintPage({
            param($s, $e)
            $j = $script:PrintJob
            $b = $e.PageBounds
            $sc = [Math]::Min($b.Width / $j.Img.Width, $b.Height / $j.Img.Height)
            $w = $j.Img.Width * $sc; $h = $j.Img.Height * $sc
            $x = ($b.Width - $w) / 2 - $e.PageSettings.HardMarginX
            $y = ($b.Height - $h) / 2 - $e.PageSettings.HardMarginY
            $e.Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $e.Graphics.DrawImage($j.Img, [single]$x, [single]$y, [single]$w, [single]$h)
            $j.Left--
            $e.HasMorePages = ($j.Left -gt 0)
        })
        $pd.Print()
        $pd.Dispose()
        return $null
    } catch {
        return $_.Exception.Message
    } finally {
        if ($img) { $img.Dispose() }
    }
}

function Write-ReprintLog([string]$type, [string]$file, [int]$copies, [string]$printer) {
    $p = Join-Path $LogDir 'in-lai.csv'
    if (-not (Test-Path $p)) { Add-Content -Path $p -Value 'ThoiGian,May,Loai,SoTam,MayIn,ChayThu,File' -Encoding UTF8 }
    $line = '{0},{1},{2},{3},"{4}",{5},"{6}"' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $env:COMPUTERNAME, $type, $copies, $printer, [int][bool]$script:Dry, $file
    Add-Content -Path $p -Value $line -Encoding UTF8
}

function Show-InLai {
    $script:RP = @{ Sel = $null; Copies = 1; Thumbs = @(); Items = @{}; Show = [int]$Cfg.ReprintShowCount }

    $f = New-Object System.Windows.Forms.Form
    $f.Text = 'Mirafilm - In lại ảnh' + $(if ($script:Dry) { '   [CHẠY THỬ - không in thật]' } else { '' })
    $f.WindowState = 'Maximized'; $f.TopMost = $true
    $f.BackColor = [System.Drawing.Color]::FromArgb(245, 245, 245); $f.KeyPreview = $true

    $top = New-Object System.Windows.Forms.Panel; $top.Dock = 'Top'; $top.Height = 70
    $info = New-Object System.Windows.Forms.Label; $info.SetBounds(15, 10, 1400, 55); $info.Font = $FontMid
    $info.Text = "Lượt chụp mới nhất ở đầu tiên. Chạm vào ảnh của khách - máy tự chọn đúng máy in (ảnh lớn / ảnh nhỏ cắt đôi).`nKhách cũ hơn: bấm 'Xem thêm lượt cũ hơn' ở dưới rồi tìm theo giờ chụp."
    if ($script:Dry) { $info.ForeColor = [System.Drawing.Color]::Firebrick; $info.Text = "[CHẠY THỬ - bấm IN chỉ ghi nhật ký, KHÔNG in thật]`n" + $info.Text }
    $top.Controls.Add($info)

    $bot = New-Object System.Windows.Forms.Panel; $bot.Dock = 'Bottom'; $bot.Height = 100; $bot.BackColor = [System.Drawing.Color]::White
    $lblSo = New-Object System.Windows.Forms.Label; $lblSo.Text = 'Số tấm:'; $lblSo.Font = $FontBig; $lblSo.SetBounds(15, 30, 110, 40)
    $btnMinus = New-Object System.Windows.Forms.Button; $btnMinus.Text = '-'; $btnMinus.Font = $FontBig; $btnMinus.SetBounds(130, 18, 70, 64)
    $lblN = New-Object System.Windows.Forms.Label; $lblN.Text = '1'; $lblN.Font = (New-Object System.Drawing.Font('Segoe UI', 26, [System.Drawing.FontStyle]::Bold))
    $lblN.TextAlign = 'MiddleCenter'; $lblN.SetBounds(205, 18, 80, 64)
    $btnPlus = New-Object System.Windows.Forms.Button; $btnPlus.Text = '+'; $btnPlus.Font = $FontBig; $btnPlus.SetBounds(290, 18, 70, 64)
    $btnPrint = New-Object System.Windows.Forms.Button; $btnPrint.Text = 'IN'; $btnPrint.Font = $FontBig; $btnPrint.SetBounds(400, 14, 260, 72)
    $btnPrint.BackColor = [System.Drawing.Color]::FromArgb(46, 125, 50); $btnPrint.ForeColor = [System.Drawing.Color]::White; $btnPrint.FlatStyle = 'Flat'
    $btnRef = New-Object System.Windows.Forms.Button; $btnRef.Text = 'Tải lại'; $btnRef.Font = $FontMid; $btnRef.SetBounds(680, 14, 150, 72)
    $btnMore = New-Object System.Windows.Forms.Button; $btnMore.Text = 'Xem thêm lượt cũ hơn'; $btnMore.Font = $FontMid; $btnMore.SetBounds(850, 14, 200, 72)
    $btnClose = New-Object System.Windows.Forms.Button; $btnClose.Text = 'Đóng'; $btnClose.Font = $FontMid; $btnClose.SetBounds(1070, 14, 130, 72)
    $selLbl = New-Object System.Windows.Forms.Label; $selLbl.Font = $FontMid; $selLbl.SetBounds(1220, 14, 600, 72)
    $bot.Controls.AddRange(@($lblSo, $btnMinus, $lblN, $btnPlus, $btnPrint, $btnRef, $btnMore, $btnClose, $selLbl))

    $flow = New-Object System.Windows.Forms.FlowLayoutPanel; $flow.Dock = 'Fill'; $flow.AutoScroll = $true
    $flow.Padding = New-Object System.Windows.Forms.Padding(10)
    $f.Controls.Add($flow); $f.Controls.Add($bot); $f.Controls.Add($top)

    $selColor = [System.Drawing.Color]::FromArgb(255, 152, 0)
    $selectTile = {
        param($tile)
        foreach ($c in $flow.Controls) { $c.BackColor = [System.Drawing.Color]::White }
        $tile.BackColor = $selColor
        $script:RP.Sel = [string]$tile.Tag
        $it = $script:RP.Items[[string]$tile.Tag]
        $selLbl.Text = "Đã chọn: lượt " + $(if ($it.Time) { $it.Time.ToString('HH:mm dd/MM') } else { $it.Session }) + "`n" + $(if ($it.Type -eq 'Large') { 'ẢNH LỚN 4x6' } elseif ($it.Type -eq 'Small') { 'ẢNH NHỎ 2x6 (cắt đôi)' } else { '?' })
    }

    $load = {
        foreach ($t in $script:RP.Thumbs) { $t.Dispose() }
        $script:RP.Thumbs = @(); $script:RP.Sel = $null; $script:RP.Items = @{}; $selLbl.Text = ''
        $flow.Controls.Clear()
        $f.Cursor = [System.Windows.Forms.Cursors]::WaitCursor
        $items = @(Get-ReprintItems ([int]$script:RP.Show))
        foreach ($it in $items) {
            $script:RP.Items[$it.Session] = $it
            $tile = New-Object System.Windows.Forms.Panel
            $tile.Size = New-Object System.Drawing.Size(300, 400); $tile.Margin = New-Object System.Windows.Forms.Padding(8)
            $tile.BackColor = [System.Drawing.Color]::White; $tile.Tag = $it.Session; $tile.Cursor = [System.Windows.Forms.Cursors]::Hand
            $pb = New-Object System.Windows.Forms.PictureBox; $pb.SizeMode = 'Zoom'; $pb.SetBounds(6, 6, 288, 318); $pb.Tag = $it.Session
            $pb.Cursor = [System.Windows.Forms.Cursors]::Hand
            try {
                $ms = New-Object IO.MemoryStream(, [IO.File]::ReadAllBytes($it.File))
                $full = [System.Drawing.Image]::FromStream($ms)
                $r = [Math]::Min(600 / $full.Width, 600 / $full.Height)
                $th = New-Object System.Drawing.Bitmap($full, [int]($full.Width * $r), [int]($full.Height * $r))
                $full.Dispose(); $ms.Dispose()
                $pb.Image = $th; $script:RP.Thumbs += $th
            } catch { }
            $lb = New-Object System.Windows.Forms.Label; $lb.SetBounds(6, 328, 288, 66); $lb.Font = $FontSmall; $lb.TextAlign = 'MiddleCenter'; $lb.Tag = $it.Session
            $ago = ''
            if ($it.Time) {
                $mins = [int]((Get-Date) - $it.Time).TotalMinutes
                $ago = $(if ($mins -lt 60) { "$mins phút trước" } elseif ($mins -lt 1440) { "$([int]($mins/60)) giờ trước" } else { "$([int]($mins/1440)) ngày trước" })
                $lb.Text = $it.Time.ToString('HH:mm  dd/MM') + "  ($ago)"
            } else { $lb.Text = $it.Session }
            if ($it.Type -eq 'Large') { $lb.Text += "`nẢNH LỚN 4x6" }
            elseif ($it.Type -eq 'Small') { $lb.Text += "`nẢNH NHỎ 2x6 (cắt đôi)" }
            else { $lb.Text += "`n" + $it.Note; $lb.ForeColor = [System.Drawing.Color]::Firebrick }
            $tile.Controls.AddRange(@($pb, $lb))
            $handler = { param($s, $e) $t = $s; if ($t -isnot [System.Windows.Forms.Panel]) { $t = $s.Parent }; & $selectTile $t }
            $tile.Add_Click($handler); $pb.Add_Click($handler); $lb.Add_Click($handler)
            $flow.Controls.Add($tile)
        }
        $f.Cursor = [System.Windows.Forms.Cursors]::Default
        $btnMore.Enabled = ($items.Count -ge [int]$script:RP.Show)
        if ($script:RP.Show -gt [int]$Cfg.ReprintShowCount -and $flow.Controls.Count -gt 0) {
            $flow.ScrollControlIntoView($flow.Controls[[Math]::Max(0, $flow.Controls.Count - [int]$Cfg.ReprintShowCount)])
        }
        if ($items.Count -eq 0) { $info.Text += "`n(Chưa có lượt chụp nào trong thư mục $($Cfg.PrintsFolder))" }
    }

    $setN = { param($n) if ($n -lt 1) { $n = 1 }; if ($n -gt 10) { $n = 10 }; $script:RP.Copies = $n; $lblN.Text = "$n" }
    $btnMinus.Add_Click({ & $setN ($script:RP.Copies - 1) })
    $btnPlus.Add_Click({ & $setN ($script:RP.Copies + 1) })
    $btnRef.Add_Click({ $script:RP.Show = [int]$Cfg.ReprintShowCount; & $load })
    $btnMore.Add_Click({ $script:RP.Show += [int]$Cfg.ReprintShowCount; & $load })
    $btnClose.Add_Click({ $f.Close() })
    $btnPrint.Add_Click({
        $key = $script:RP.Sel
        if (-not $key) { Say 'Chưa chọn ảnh. Chạm vào ảnh cần in trước.'; return }
        $it = $script:RP.Items[$key]
        if ($it.Type -eq 'Unknown') { Say 'Không rõ ảnh này là ảnh lớn hay nhỏ - báo quản lý.'; return }
        $n = $script:RP.Copies
        $loai = $(if ($it.Type -eq 'Small') { 'ẢNH NHỎ 2x6 (cắt đôi)' } else { 'ẢNH LỚN 4x6' })
        $t = $(if ($it.Time) { $it.Time.ToString('HH:mm dd/MM') } else { $it.Session })
        if (-not (Ask "In $n tấm $loai`nLượt chụp lúc: $t`nMáy in: $($it.Printer)`n`nXác nhận in?")) { return }
        $btnPrint.Enabled = $false; $btnPrint.Text = 'Đang in...'; [System.Windows.Forms.Application]::DoEvents()
        $err = Invoke-PrintImage $it.File $it.Printer $n
        $btnPrint.Enabled = $true; $btnPrint.Text = 'IN'
        if ($err) { Write-Log "LOI in lai: $err"; Say "KHÔNG IN ĐƯỢC:`n$err`n`nKiểm tra máy in có bật / còn giấy không."; return }
        Write-ReprintLog $it.Type $it.File $n $it.Printer
        Write-Log "In lai $n tam $($it.Type) -> $($it.Printer) : $($it.File)"
        & $setN 1
        if ($script:Dry) { Say "[CHẠY THỬ] Lệnh in hợp lệ - KHÔNG in thật.`n`nNếu chạy thật sẽ in $n tấm ra máy '$($it.Printer)'`nFile: $($it.File)" }
        else { Say "Đã gửi lệnh in $n tấm." }
    })
    $f.Add_KeyDown({ param($s, $e) if ($e.KeyCode -eq 'Escape') { $f.Close() } })
    $f.Add_Shown({ & $load })
    $f.Add_FormClosed({ foreach ($t in $script:RP.Thumbs) { $t.Dispose() } })
    [void]$f.ShowDialog()
}

# ---------------------------------------------------------------- kiem tra (chi doc)
function Invoke-KiemTra {
    $L = New-Object System.Collections.Generic.List[string]
    $ok = { param($c, $t) $L.Add($(if ($c) { '[OK]  ' } else { '[LOI] ' }) + $t) }
    $L.Add("KIEM TRA MAY $env:COMPUTERNAME - $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')")
    $L.Add('')
    & $ok (Test-Path ([string]$Cfg.AppExe)) "App: $($Cfg.AppExe)"
    & $ok (Test-Path $UniDir) "Unibooth: $UniDir"
    $psRun = Get-Process -Name 'Photoshop' -ErrorAction SilentlyContinue | Select-Object -First 1
    & $ok (Test-Path ([string]$Cfg.PhotoshopExe)) "Photoshop trong config: $($Cfg.PhotoshopExe)"
    if ($psRun) { $L.Add("      Photoshop dang chay tu: $($psRun.Path)") } else { $L.Add('      Photoshop dang KHONG chay') }
    $found = @()
    foreach ($pf in @($env:ProgramFiles, ${env:ProgramFiles(x86)}) | Where-Object { $_ }) {
        $found += Get-ChildItem (Join-Path $pf 'Adobe') -Filter 'Photoshop.exe' -Recurse -Depth 2 -File -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
    }
    $L.Add("      Photoshop.exe tim thay: " + $(if ($found) { $found -join ' | ' } else { '(khong co trong Program Files\Adobe)' }))
    $appRun = Get-Process -Name $AppName -ErrorAction SilentlyContinue
    $L.Add("      App chup dang chay: " + $(if ($appRun) { 'CO' } else { 'KHONG' }))
    foreach ($d in $Cfg.DropletProcesses) { $L.Add("      Droplet $d dang chay: " + $(if (Get-Process -Name $d -ErrorAction SilentlyContinue) { 'CO' } else { 'khong' })) }
    $L.Add('')
    $printers = @([System.Drawing.Printing.PrinterSettings]::InstalledPrinters)
    & $ok ($printers -contains [string]$Cfg.PrinterSmall) "May in anh NHO: '$($Cfg.PrinterSmall)'"
    & $ok ($printers -contains [string]$Cfg.PrinterLarge) "May in anh LON: '$($Cfg.PrinterLarge)'"
    $L.Add('      Tat ca may in: ' + ($printers -join ' | '))
    foreach ($pn in @([string]$Cfg.PrinterSmall, [string]$Cfg.PrinterLarge)) {
        if ($printers -contains $pn) {
            $s = New-Object System.Drawing.Printing.PrinterSettings; $s.PrinterName = $pn
            $ps = $s.DefaultPageSettings.PaperSize
            $L.Add("      '$pn': giay mac dinh = $($ps.PaperName) ($([math]::Round($ps.Width/100,2)) x $([math]::Round($ps.Height/100,2)) inch)")
        }
    }
    $L.Add('')
    $items = @(Get-ReprintItems 6)
    & $ok ($items.Count -gt 0) "In lai: tim thay $($items.Count) luot gan nhat"
    foreach ($it in $items) { $L.Add("      $($it.Session) -> $($it.Type) -> $([IO.Path]::GetFileName($it.File)) -> $($it.Printer)") }
    $L.Add('')
    foreach ($it in ($items | Select-Object -First 3)) {
        try {
            $ms = New-Object IO.MemoryStream(, [IO.File]::ReadAllBytes($it.File))
            $im = [System.Drawing.Image]::FromStream($ms)
            & $ok $true "Mo duoc anh $([IO.Path]::GetFileName($it.File)): $($im.Width)x$($im.Height) px"
            $im.Dispose(); $ms.Dispose()
        } catch { & $ok $false "Khong mo duoc anh $($it.File): $($_.Exception.Message)" }
    }
    try { $tf = New-Object System.Windows.Forms.Form; $tf.Font = $FontBig; $tf.Dispose(); & $ok $true 'Giao dien (font, form) tao duoc' } catch { & $ok $false "Giao dien loi: $($_.Exception.Message)" }
    $L.Add('')
    $L.Add("O dia con trong: $(Get-FreeGB) GB (canh bao duoi $($Cfg.MinFreeGB) GB)")
    $t = [IO.Path]::GetTempPath()
    $tf = Get-ChildItem -LiteralPath $t -Recurse -File -Force -ErrorAction SilentlyContinue
    $L.Add("%temp% ($t): $(@($tf).Count) file, $([math]::Round((($tf | Measure-Object Length -Sum).Sum)/1GB,2)) GB")
    $L.Add("Thu muc se don (giu $($Cfg.KeepDays) ngay):")
    foreach ($d in Get-CleanupTargets) {
        $all = @(Get-ChildItem -LiteralPath $d -Recurse -File -Force -ErrorAction SilentlyContinue)
        $L.Add("      $d : $($all.Count) file, $([math]::Round((($all | Measure-Object Length -Sum).Sum)/1GB,2)) GB")
    }
    $old = Get-OldFiles ([int]$Cfg.KeepDays)
    if ($script:Dry -and $old) { Remove-OldFiles $old | Out-Null }
    $L.Add("=> Neu bam DON BO NHO se xoa: $($old.Count) file, $([math]::Round((($old | Measure-Object Length -Sum).Sum)/1GB,2)) GB")
    $L.Add('')
    $L.Add("Khach dang chup (anh moi trong 2 phut): $(Test-SessionBusy)")
    $out = Join-Path $LogDir 'kiem-tra.txt'
    $L | Set-Content -Path $out -Encoding UTF8
    Write-Log "Kiem tra -> $out"
    if (-not $NoGui -and -not $Silent) {
        $f = New-Object System.Windows.Forms.Form
        $f.Text = 'Mirafilm - Kiểm tra máy'; $f.Size = New-Object System.Drawing.Size(1100, 700); $f.StartPosition = 'CenterScreen'; $f.TopMost = $true
        $tb = New-Object System.Windows.Forms.TextBox; $tb.Multiline = $true; $tb.ScrollBars = 'Both'; $tb.ReadOnly = $true; $tb.WordWrap = $false
        $tb.Dock = 'Fill'; $tb.Font = New-Object System.Drawing.Font('Consolas', 10); $tb.Text = ($L -join "`r`n")
        $f.Controls.Add($tb); [void]$f.ShowDialog()
    }
}

# ---------------------------------------------------------------- bang nut chinh
function Show-Panel {
    $f = New-Object System.Windows.Forms.Form
    $f.Text = "Mirafilm - Bảng điều khiển ($env:COMPUTERNAME)" + $(if ($script:Dry) { '  [CHẠY THỬ]' } else { '' })
    $f.Size = New-Object System.Drawing.Size(560, 700); $f.StartPosition = 'CenterScreen'
    $f.TopMost = $true; $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false
    $f.BackColor = [System.Drawing.Color]::White

    $status = New-Object System.Windows.Forms.Label; $status.Font = $FontMid; $status.SetBounds(20, 10, 510, 50)
    $refresh = {
        $free = Get-FreeGB
        $status.Text = "Ổ đĩa còn trống: $free GB"
        $status.ForeColor = $(if ($free -ge 0 -and $free -lt [double]$Cfg.MinFreeGB) { [System.Drawing.Color]::Firebrick } else { [System.Drawing.Color]::FromArgb(60, 60, 60) })
        if ($free -ge 0 -and $free -lt [double]$Cfg.MinFreeGB) { $status.Text += '  - SẮP ĐẦY, bấm Dọn bộ nhớ' }
        if ($script:Dry) { $status.Text = "CHẠY THỬ: không tắt / không xoá / không in`n" + $status.Text; $status.ForeColor = [System.Drawing.Color]::Firebrick }
    }

    $mk = {
        param($text, $y, $h, $r, $g, $b, $isBig)
        $btn = New-Object System.Windows.Forms.Button
        $btn.Text = $text; $btn.SetBounds(20, $y, 505, $h)
        $btn.Font = $(if ($isBig) { $FontBig } else { $FontMid })
        $btn.BackColor = [System.Drawing.Color]::FromArgb($r, $g, $b); $btn.ForeColor = [System.Drawing.Color]::White
        $btn.FlatStyle = 'Flat'; $btn.FlatAppearance.BorderSize = 0
        $f.Controls.Add($btn); return $btn
    }

    $b1 = & $mk '1   IN LẠI ẢNH'                          65  90  46 125 50  $true
    $b2 = & $mk '2   SỬA LỖI MẤT FILTER (nhanh)'          165 90  239 108 0  $true
    $b3 = & $mk '    Vẫn lỗi? Sửa + khởi động lại máy'    265 55  191 84 0   $false
    $b4 = & $mk '3   DỌN BỘ NHỚ'                          335 80  25 118 210 $true
    $b5 = & $mk '4   TẮT MÁY CUỐI NGÀY'                   430 80  183 28 28  $true
    $b6 = & $mk '    Kiểm tra máy (chỉ đọc)'              525 50  97 97 97   $false
    $f.Controls.Add($status)

    $b1.Add_Click({ $f.Hide(); Show-InLai; $f.Show() })
    $b2.Add_Click({ $f.Hide(); Invoke-SuaFilter; & $refresh; $f.Show() })
    $b3.Add_Click({ $f.Hide(); Invoke-SuaFilter -Restart; $f.Show() })
    $b4.Add_Click({ $f.Hide(); Invoke-DonBoNho; & $refresh; $f.Show() })
    $b5.Add_Click({ $f.Hide(); Invoke-TatMay; $f.Show() })
    $b6.Add_Click({ $f.Hide(); Invoke-KiemTra; & $refresh; $f.Show() })
    $f.Add_Shown({ & $refresh })
    [void]$f.ShowDialog()
}

# =====================================================================
if ($NoGui) { return }   # de nap ham khi kiem thu
$created = $false
$mtx = New-Object System.Threading.Mutex($true, "MirafilmBoothTools_$Action", [ref]$created)
if (-not $created) { exit 0 }
try {
    switch ($Action) {
        'Panel'            { Show-Panel }
        'InLai'            { Show-InLai }
        'SuaFilter'        { Invoke-SuaFilter }
        'SuaFilterRestart' { Invoke-SuaFilter -Restart }
        'DonBoNho'         { Invoke-DonBoNho }
        'TatMay'           { Invoke-TatMay }
        'KhoiDong'         { Invoke-KhoiDong }
        'KiemTra'          { Invoke-KiemTra }
        'DongBoKhung'      { Invoke-DongBoKhung }
        default            { Show-Panel }
    }
} catch {
    Write-Log "LOI: $($_.Exception.Message)"
    Close-Progress
    Say "Có lỗi: $($_.Exception.Message)`nChụp màn hình gửi quản lý."
} finally { $mtx.ReleaseMutex() }
