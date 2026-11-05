@echo off
REM ============================================================
REM VERA system backup (Windows)
REM ------------------------------------------------------------
REM Makes a dated backup of the whole system's data:
REM   1. the MySQL database  -> database\backups\vera_<date>_<time>.sql
REM   2. the uploaded ID/selfie photos (backend\uploads) -> database\backups\uploads_<date>_<time>\
REM The code itself is backed up on GitHub.
REM
REM Usage (from the VERA folder or by double-clicking):
REM   database\backup.bat                     local MySQL, database "vera", user "root"
REM   database\backup.bat HOST PORT USER DB   e.g. a Railway database:
REM   database\backup.bat containers-us-west-1.railway.app 6543 root railway
REM You are asked for the MySQL password; it is never stored in this file.
REM Backups contain personal data: database\backups is git-ignored. Never commit it.
REM ============================================================
setlocal

set "DB_HOST=%~1"
if "%DB_HOST%"=="" set "DB_HOST=localhost"
set "DB_PORT=%~2"
if "%DB_PORT%"=="" set "DB_PORT=3306"
set "DB_USER=%~3"
if "%DB_USER%"=="" set "DB_USER=root"
set "DB_NAME=%~4"
if "%DB_NAME%"=="" set "DB_NAME=vera"

set "HERE=%~dp0"
set "BACKUP_DIR=%HERE%backups"
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

REM Find mysqldump: on the PATH, or in the default MySQL Server 8 install folders
set "DUMP=mysqldump"
where mysqldump >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqldump.exe" set "DUMP=C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqldump.exe"
  if exist "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe" set "DUMP=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
)

REM Date and time stamp that does not depend on the Windows region settings
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set "STAMP=%%i"
set "OUT=%BACKUP_DIR%\vera_%STAMP%.sql"

echo.
echo Backing up database "%DB_NAME%" on %DB_HOST%:%DB_PORT% as %DB_USER% ...
"%DUMP%" --host=%DB_HOST% --port=%DB_PORT% --user=%DB_USER% -p --single-transaction --routines --triggers --set-gtid-purged=OFF --result-file="%OUT%" %DB_NAME%
if errorlevel 1 (
  echo.
  echo BACKUP FAILED. Check the password, the host and that mysqldump is installed.
  if exist "%OUT%" del "%OUT%"
  exit /b 1
)
echo Database saved to: %OUT%

REM Uploaded verification photos (only exist on a local run; on Railway they live on its volume)
set "UPLOADS=%HERE%..\backend\uploads"
if exist "%UPLOADS%" (
  xcopy "%UPLOADS%" "%BACKUP_DIR%\uploads_%STAMP%\" /E /I /Q /Y >nul
  echo Photos saved to:   %BACKUP_DIR%\uploads_%STAMP%\
) else (
  echo No local backend\uploads folder found - photo backup skipped.
)

echo.
echo Backup complete. To test it, restore into a copy:  database\restore.bat "%OUT%"
endlocal
