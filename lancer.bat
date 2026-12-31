@echo off
title Balade 3D Memorial Thomas Sankara - Serveur Vite
echo ============================================================
echo   Lancement de la Balade 3D au Memorial Thomas Sankara...
echo   (Cadeau d'anniversaire 19 ans d'Epiphanie)
echo ============================================================
if not exist "node_modules" (
  echo Installation des dependances npm...
  call npm install
)
start "" "http://localhost:5173"
call npm run dev
pause
