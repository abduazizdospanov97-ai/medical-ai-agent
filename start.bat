@echo off
title Medical AI - Barcha Servislar
color 0A
cls
echo.
echo  ==========================================
echo    MEDICAL AI - To'liq tizim ishga tushadi
echo  ==========================================
echo.
echo  [1/3] ML API (Python FastAPI - port 8000)
start "ML API" cmd /k "cd /d %~dp0 && python -m uvicorn api.main:app --host 0.0.0.0 --port 8000"
timeout /t 4 /nobreak > nul

echo  [2/3] Backend (Node.js - port 5000)
start "Node Backend" cmd /k "cd /d %~dp0backend && node src/app.js"
timeout /t 2 /nobreak > nul

echo  [3/3] Frontend (React - port 3000)
start "React Frontend" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 3000 --strictPort"
timeout /t 4 /nobreak > nul

echo.
echo  ==========================================
echo   Barcha servislar ishga tushdi!
echo  ==========================================
echo.
echo   Web:      http://localhost:3000
echo   API:      http://localhost:5000/api/health
echo   ML API:   http://localhost:8000/health
echo.
echo   Admin login:   admin / admin123
echo   Shifokor:      dr_alisher / doctor123
echo  ==========================================
echo.
pause
