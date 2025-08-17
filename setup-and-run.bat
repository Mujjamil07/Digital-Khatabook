@echo off
cd /d "%~dp0"
echo Installing dependencies...
npm install
echo Starting Expo development server...
npx expo start --web --clear
pause