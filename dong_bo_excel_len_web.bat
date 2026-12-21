@echo off
chcp 65001 >nul
title Dong bo Excel data.xlsx len eHome (Supabase)
echo ============================================================
echo   DONG BO DU LIEU PHONG TRO TU D:\autoupdate\data.xlsx
echo   LEN WEB eHome (https://www.ehome.id.vn)
echo ============================================================
echo.

set "PYTHON_EXE=D:\autoupdate\.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" (
    set "PYTHON_EXE=python"
)

"%PYTHON_EXE%" "%~dp0scripts\sync_excel_to_supabase.py" %*

echo.
pause
