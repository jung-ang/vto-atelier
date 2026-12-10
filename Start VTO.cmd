@echo off
cd /d "%~dp0"
python tools\serve-demo.py
if errorlevel 1 pause
