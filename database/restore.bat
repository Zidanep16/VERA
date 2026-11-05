@echo off
REM ============================================================
REM VERA restore (Windows)
REM ------------------------------------------------------------
REM Restores a backup made by backup.bat into a database.
REM By default it restores into a SEPARATE copy called "vera_restore",
REM so the live "vera" database is never overwritten by accident.
REM
REM Usage:
REM   database\restore.bat BACKUP_FILE                    -> into vera_restore on localhost
REM   database\restore.bat BACKUP_FILE vera                -> overwrite vera (asks you to confirm)
REM   database\restore.bat BACKUP_FILE DB HOST PORT USER   -> any database / server
REM You are asked for the MySQL password.
REM ============================================================
setlocal

set "FILE=%~1"
if "%FILE%"=="" (
  echo Usage: database\restore.bat BACKUP_FILE [DB] [HOST] [PORT] [USER]
  exit /b 1
)
if not exist "%FILE%" (
  echo Backup file not found: %FILE%
  exit /b 1
)
set "DB_NAME=%~2"
if "%DB_NAME%"=="" set "DB_NAME=vera_restore"
set "DB_HOST=%~3"
if "%DB_HOST%"=="" set "DB_HOST=localhost"
set "DB_PORT=%~4"
if "%DB_PORT%"=="" set "DB_PORT=3306"
set "DB_USER=%~5"
if "%DB_USER%"=="" set "DB_USER=root"

if /i "%DB_NAME%"=="vera" (
  echo WARNING: this replaces the tables in the "vera" database with the backup.
  set /p "OK=Type YES to continue: "
)
if /i "%DB_NAME%"=="vera" if not "%OK%"=="YES" (
  echo Cancelled.
  exit /b 1
)

set "MYSQL=mysql"
where mysql >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" set "MYSQL=C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
  if exist "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" set "MYSQL=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
)

echo Restoring "%FILE%" into database "%DB_NAME%" on %DB_HOST%:%DB_PORT% ...
"%MYSQL%" --host=%DB_HOST% --port=%DB_PORT% --user=%DB_USER% -p -e "CREATE DATABASE IF NOT EXISTS `%DB_NAME%` CHARACTER SET utf8mb4; USE `%DB_NAME%`; SOURCE %FILE:\=/%;"
if errorlevel 1 (
  echo RESTORE FAILED.
  exit /b 1
)

echo.
echo Restore complete. Check it in MySQL Workbench, for example:
echo   SELECT COUNT(*) FROM %DB_NAME%.users;  SELECT COUNT(*) FROM %DB_NAME%.rides;
endlocal
