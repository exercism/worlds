@echo off
if "%~1"=="" (
  call "%~dp0interop.bat" number_lines space_invaders
  exit /b 0
)
setlocal
set "INTEROP_FUNCTION=%~1"
if "%INTEROP_FUNCTION:~0,1%"=="@" (
  set "INTEROP_LINE=%INTEROP_FUNCTION:~1%"
  shift
) else set "INTEROP_LINE=0"
goto %~1

:: Moves the laser cannon one position to the left.
:move_left
call "%~dp0interop.bat" exec_interop move_left %INTEROP_LINE%
exit /b 0

:: Moves the laser cannon one position to the right.
:move_right
call "%~dp0interop.bat" exec_interop move_right %INTEROP_LINE%
exit /b 0

:: Fires the laser upwards.
:shoot
call "%~dp0interop.bat" exec_interop shoot %INTEROP_LINE%
exit /b 0

:: Says whether an alien is above the laser cannon.
:is_alien_above
call "%~dp0interop.bat" exec_interop is_alien_above %INTEROP_LINE%
if "%INTEROP_REPLY%"=="true" (exit /b 0) else (exit /b 1)
