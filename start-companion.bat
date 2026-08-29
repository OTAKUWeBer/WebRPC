@echo off
title Discord RPC Browser Companion
cls
echo ========================================================
echo       Starting Discord Rich Presence Companion
echo ========================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo Starting Node.js Companion Bridge...
    node companion\server.js
    goto end
)

where python >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo Starting Python Companion Bridge...
    python companion\server.py
    goto end
)

echo ERROR: Neither Node.js nor Python was found on your system!
echo Please install Node.js (https://nodejs.org) to run the companion bridge.
echo.
pause

:end
