@echo off
setlocal EnableDelayedExpansion

echo ============================================================
echo   CDT-KiCAD: On-Demand Service Launcher (PC 171)
echo ============================================================

set "SCRIPT_DIR=%~dp0"
set "REPO_ROOT=%SCRIPT_DIR%.."
cd /d "%REPO_ROOT%"

:: Check Node.js
where node >nul 2>nul
if !errorlevel! neq 0 (
    echo [ERROR] Node.js is not found in PATH. Please install Node.js 20+.
    exit /b 1
)

:: Check build
if not exist "%REPO_ROOT%\dist\index.js" (
    echo [INFO] Building TypeScript project...
    call npm run build
    if !errorlevel! neq 0 (
        echo [ERROR] Build failed.
        exit /b 1
    )
)

:: Configuration
set "PORT=%~1"
if "%PORT%"=="" set "PORT=8816"

set "TRANSPORT=%~2"
if "%TRANSPORT%"=="" set "TRANSPORT=http"

if "%KICAD_MCP_TOKEN%"=="" (
    set "KICAD_MCP_TOKEN=cdt-kicad-session-token"
)

set "MCP_TRANSPORT=%TRANSPORT%"
set "MCP_HOST=127.0.0.1"
set "MCP_PORT=%PORT%"

echo [INFO] Transport: %MCP_TRANSPORT%
echo [INFO] Port:      %MCP_PORT%
echo [INFO] Node:      node dist\index.js
echo [INFO] Note:      KiCad 10 CLI and pcbnew Python bindings are active.
echo ------------------------------------------------------------
echo Starting CDT-KiCAD service...

node dist\index.js
exit /b %errorlevel%
