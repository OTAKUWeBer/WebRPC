@echo off
setlocal enabledelayedexpansion
title Discord RPC Native Host Installer

echo ========================================================
echo   Discord RPC Native Host Registry Installer (Windows)
echo ========================================================
echo.

set HOST_NAME=com.antigravity.browser_discord_rpc
set SCRIPT_DIR=%~dp0
set COMPANION_SCRIPT=%SCRIPT_DIR%companion\server.js
set MANIFEST_FIREFOX=%SCRIPT_DIR%companion\firefox_manifest.json
set MANIFEST_CHROME=%SCRIPT_DIR%companion\chrome_manifest.json
set WRAPPER_BAT=%SCRIPT_DIR%companion\host-runner.bat

echo Creating host runner wrapper...
echo @echo off > "%WRAPPER_BAT%"
echo node "%COMPANION_SCRIPT%" --native-messaging >> "%WRAPPER_BAT%"

echo Writing native manifests...
set ESCAPED_WRAPPER=%WRAPPER_BAT:\=\\%
(
  echo {
  echo   "name": "%HOST_NAME%",
  echo   "description": "Discord Rich Presence Bridge Host for Firefox",
  echo   "path": "%ESCAPED_WRAPPER%",
  echo   "type": "stdio",
  echo   "allowed_extensions": ["discord-rpc-extension@antigravity.dev"]
  echo }
) > "%MANIFEST_FIREFOX%"

(
  echo {
  echo   "name": "%HOST_NAME%",
  echo   "description": "Discord Rich Presence Bridge Host for Chrome",
  echo   "path": "%ESCAPED_WRAPPER%",
  echo   "type": "stdio",
  echo   "allowed_origins": ["chrome-extension://*/"]
  echo }
) > "%MANIFEST_CHROME%"

echo Registering in Windows Registry...
REG ADD "HKCU\Software\Mozilla\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%MANIFEST_FIREFOX%" /f >nul
REG ADD "HKCU\Software\Google\Chrome\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%MANIFEST_CHROME%" /f >nul

echo.
echo Native messaging host registered successfully!
echo You can now use Native Messaging Host mode in Firefox and Chrome.
echo.
pause
