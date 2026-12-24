@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto check
echo Creating the NeuroScan Python environment...
py -3.11 -m venv .venv
if not errorlevel 1 goto check
py -3.12 -m venv .venv
if not errorlevel 1 goto check
python -m venv .venv
if not errorlevel 1 goto check
echo Python 3.11 or 3.12 is required. Install it and run this file again.
pause
exit /b 1
:check
".venv\Scripts\python.exe" -c "import fastapi, uvicorn, numpy, PIL, nibabel, pydicom, multipart" >nul 2>&1
if not errorlevel 1 goto launch
echo Installing application dependencies. Internet access is needed for this step.
".venv\Scripts\python.exe" -m pip install -r backend\requirements.txt
if errorlevel 1 goto failed
:launch
".venv\Scripts\python.exe" scripts\launch.py
if errorlevel 1 goto failed
exit /b 0
:failed
echo NeuroScan could not start. See the message above.
pause
exit /b 1
