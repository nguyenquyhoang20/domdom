@echo off
rem Bam dup file nay de build game Dom Dom va dua len server (Cloudflare Pages).
rem Nho dong Cocos Creator truoc khi chay.
title Dom Dom - build va dua len server

echo === 1/2  Build game ===
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\build-domdom.ps1"
if errorlevel 1 goto loi

echo.
echo === 2/2  Dua len Cloudflare ===
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\deploy-cloudflare.ps1"
if errorlevel 1 goto loi

echo.
echo Hoan tat. Mo link o tren de choi thu.
pause
exit /b 0

:loi
echo.
echo CO LOI - doc dong mau do/vang o tren. Khong co gi bi thay doi tren server.
pause
exit /b 1
