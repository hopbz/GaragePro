@echo off
echo ============================================
echo  FIX PASSWORD - GaraPro
echo ============================================
echo.

:: Buoc 1: Set password ve placeholder trong DB (neu DB dang chay)
echo [1/3] Reset password trong database...
docker exec garage-mysql mysql -uroot -proot garage_management -e "UPDATE users SET password='RESET_ON_STARTUP', is_active=1 WHERE username IN ('admin','manager','receptionist','cashier');" 2>nul
if %errorlevel% equ 0 (
    echo     OK - Da reset password trong DB
) else (
    echo     SKIP - DB chua chay, se xu ly khi rebuild
)

echo.
echo [2/3] Rebuild backend voi code moi...
echo     (Qua trinh nay mat 3-5 phut, vui long doi...)
echo.
docker-compose up --build -d --no-deps backend

echo.
echo [3/3] Cho backend khoi dong (60 giay)...
timeout /t 60 /nobreak > nul

echo.
echo Kiem tra ket qua...
docker exec garage-backend wget -qO- http://localhost:8080/api/actuator/health 2>nul
if %errorlevel% equ 0 (
    echo.
    echo ============================================
    echo  THANH CONG!
    echo  Dang nhap tai: http://localhost:3000
    echo  Tai khoan: admin / Admin@123
    echo ============================================
) else (
    echo.
    echo Backend chua san sang. Cho them 30 giay...
    timeout /t 30 /nobreak > nul
    echo Thu dang nhap tai: http://localhost:3000
    echo Tai khoan: admin / Admin@123
)

echo.
pause
