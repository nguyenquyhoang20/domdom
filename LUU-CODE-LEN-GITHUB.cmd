@echo off
rem Bam dup file nay de luu code Dom Dom len GitHub (commit + push).
rem Khong cap nhat game cho nguoi choi: viec do la DUA-GAME-LEN-SERVER.cmd.
title Dom Dom - luu code len GitHub
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\luu-code-github.ps1"
echo.
pause
