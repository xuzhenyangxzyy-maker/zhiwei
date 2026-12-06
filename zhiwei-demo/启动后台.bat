@echo off
chcp 65001 >nul
title ZhiWei Admin

set LOCALNODE=node
where node >nul 2>nul
if errorlevel 1 set LOCALNODE=C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe
if not exist "%LOCALNODE%" goto NONODE

echo Starting admin server on http://localhost:5174
echo   Admin : http://localhost:5174/admin.html
echo   Front : http://localhost:5174/index.html
echo.
echo Saving writes assets\data-admin.js, then refresh the front end.
echo.

start "" http://localhost:5174/admin.html
"%LOCALNODE%" "%~dp0server.js"
pause
exit /b 0

:NONODE
echo Node.js not found. Install Node 18+ first.
pause
exit /b 1
