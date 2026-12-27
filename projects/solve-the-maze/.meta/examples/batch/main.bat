@echo off
call maze

call :walk 2
call maze turn_left
call :walk 2
call maze turn_left
call :walk 2
call maze turn_right
call :walk 2
call maze turn_right
call :walk 6
call maze turn_left
call :walk 2
exit /b 0

:walk
for /l %%i in (1,1,%1) do call maze move
exit /b 0
