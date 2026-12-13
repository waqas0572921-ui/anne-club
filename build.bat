@echo off
setlocal EnableExtensions EnableDelayedExpansion
title MESH WORKFLOW v1.1 - Build
cd /d "%~dp0"
set "ROOT=%CD%"
set "TOOLS=%ROOT%\.tools"
set "OUT=%ROOT%\out"
set "STAGE=%OUT%\stage"
set "EXT=%ROOT%\extension\com.mesh.workflow"

echo.
echo  ==============================================
echo     MESH WORKFLOW v1.1  -  one-click build
echo  ==============================================
echo.

rem ---------- 1. checks ----------
ver | find "Windows" >nul || (echo [X] Windows is required. & goto :fail)
if not exist "%TOOLS%" mkdir "%TOOLS%"
for /f "usebackq" %%F in (`powershell -NoProfile -Command "[math]::Floor((Get-PSDrive ((Get-Location).Drive.Name)).Free/1GB)"`) do set FREEGB=%%F
if defined FREEGB if !FREEGB! LSS 3 (echo [X] Need at least 3 GB free disk space, found !FREEGB! GB. & goto :fail)
echo [1/7] System check OK  (free space: !FREEGB! GB)

rem ---------- 2. .NET 8 SDK ----------
set "DOTNET="
where dotnet >nul 2>nul && (
  dotnet --list-sdks 2>nul | findstr /b "8." >nul && set "DOTNET=dotnet"
)
if not defined DOTNET if exist "%TOOLS%\dotnet\dotnet.exe" set "DOTNET=%TOOLS%\dotnet\dotnet.exe"
if not defined DOTNET (
  echo [2/7] Downloading .NET 8 SDK into .tools  ^(one time, ~250 MB^)...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest 'https://dot.net/v1/dotnet-install.ps1' -OutFile '%TOOLS%\dotnet-install.ps1' -UseBasicParsing; & '%TOOLS%\dotnet-install.ps1' -Channel 8.0 -InstallDir '%TOOLS%\dotnet' -NoPath" || (echo [X] .NET download failed. Check internet. & goto :fail)
  set "DOTNET=%TOOLS%\dotnet\dotnet.exe"
)
set DOTNET_CLI_TELEMETRY_OPTOUT=1
set DOTNET_NOLOGO=1
echo [2/7] .NET 8 SDK ready

rem ---------- 3. Inno Setup 6 ----------
set "ISCC="
if exist "%TOOLS%\inno\ISCC.exe" set "ISCC=%TOOLS%\inno\ISCC.exe"
if not defined ISCC if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if not defined ISCC if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"
if not defined ISCC (
  echo [3/7] Downloading Inno Setup 6 into .tools ...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest 'https://jrsoftware.org/download.php/is.exe' -OutFile '%TOOLS%\innosetup.exe' -UseBasicParsing" || (echo [X] Inno Setup download failed. & goto :fail)
  "%TOOLS%\innosetup.exe" /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CURRENTUSER /NOICONS /DIR="%TOOLS%\inno"
  if not exist "%TOOLS%\inno\ISCC.exe" (echo [X] Inno Setup install failed. & goto :fail)
  set "ISCC=%TOOLS%\inno\ISCC.exe"
)
echo [3/7] Inno Setup ready

rem ---------- 4. sync shared files (license, library, tiers, theme) ----------
if not exist "%EXT%\js\shared" mkdir "%EXT%\js\shared"
if not exist "%ROOT%\manager\web\shared" mkdir "%ROOT%\manager\web\shared"
for %%F in (license-core.js library-core.js library-rules.json tiers.json public-key.json theme.css) do (
  copy /y "%ROOT%\shared\%%F" "%EXT%\js\shared\%%F" >nul || goto :fail
  copy /y "%ROOT%\shared\%%F" "%ROOT%\manager\web\shared\%%F" >nul || goto :fail
  fc /b "%ROOT%\shared\%%F" "%EXT%\js\shared\%%F" >nul || (echo [X] copy mismatch %%F & goto :fail)
  fc /b "%ROOT%\shared\%%F" "%ROOT%\manager\web\shared\%%F" >nul || (echo [X] copy mismatch %%F & goto :fail)
)
copy /y "%ROOT%\shared\theme.css" "%EXT%\css\theme.css" >nul || goto :fail
powershell -NoProfile -Command "if ((Get-Content '%ROOT%\shared\public-key.json' -Raw | ConvertFrom-Json).offline) { exit 0 } else { exit 1 }" || (
  echo [!] WARNING: shared\public-key.json has no public key yet - licenses cannot activate.
  echo     Open OWNER\LicenseGenerator\index.html, create a key, paste the public key. See README.
)
echo [4/7] Shared files synced

rem ---------- 5. tests (only if Node.js is installed) ----------
where node >nul 2>nul && (
  node "%ROOT%\tests\license.test.js" || (echo [X] Tests failed. & goto :fail)
  echo [5/7] Tests passed
) || echo [5/7] Node.js not found - tests skipped

rem ---------- 6. publish Manager + stage extension ----------
if exist "%STAGE%" rmdir /s /q "%STAGE%"
"%DOTNET%" publish "%ROOT%\manager\MESHWorkflowManager.csproj" -c Release -r win-x64 --self-contained true -o "%STAGE%\manager" || (echo [X] Manager build failed. & goto :fail)
robocopy "%EXT%" "%STAGE%\extension\com.mesh.workflow" /E /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (echo [X] Copying extension failed. & goto :fail)
echo [6/7] Manager + extension staged

rem optional code signing: set MESH_SIGN_CMD to a command that signs the file passed as %%1
if defined MESH_SIGN_CMD call %MESH_SIGN_CMD% "%STAGE%\manager\MESHWorkflowManager.exe"

rem ---------- 7. installer ----------
"%ISCC%" /Q "/DSourceDir=%STAGE%" "/DOutDir=%OUT%" "%ROOT%\installer\MESH_WORKFLOW_Setup.iss" || (echo [X] Installer build failed. & goto :fail)
if defined MESH_SIGN_CMD call %MESH_SIGN_CMD% "%OUT%\MESH_WORKFLOW_Setup.exe"
powershell -NoProfile -Command "Get-FileHash '%OUT%\MESH_WORKFLOW_Setup.exe' -Algorithm SHA256 | ForEach-Object { $_.Hash + '  MESH_WORKFLOW_Setup.exe' }" > "%OUT%\SHA256SUMS.txt"
echo [7/7] Installer ready
echo.
echo   DONE:  %OUT%\MESH_WORKFLOW_Setup.exe
echo.
if not defined CI pause
exit /b 0

:fail
echo.
echo   BUILD FAILED - read the message above.
if not defined CI pause
exit /b 1
