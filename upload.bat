@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo [1/3] 변경된 파일 모으는 중...
git add .

echo [2/3] 저장(커밋) 중...
set msg=%date% %time%
git commit -m "Update %msg%"

echo [3/3] GitHub로 한 번에 업로드 중...
git push origin main

echo.
echo 완료되었습니다! 창을 닫으셔도 됩니다.
pause