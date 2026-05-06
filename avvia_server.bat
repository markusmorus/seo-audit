@echo off
title SEO Audit Server
echo ============================================
echo   Avvio Server SEO & Accessibility Auditor
echo ============================================
echo.
cd /d "%~dp0"
echo Cartella: %cd%
echo.
echo Avvio server Flask...
echo.
echo Dopo l'avvio, apri nel browser:
echo http://localhost/dashboard/progetti/seo-audit/index.html
echo.
echo Per fermare: chiudi questa finestra o CTRL+C
echo ============================================
echo.
timeout /t 3 >nul
start "" http://localhost/dashboard/progetti/seo-audit/index.html
python server.py
pause