@echo off
call maze

:next_step
call maze can_turn_left
if not errorlevel 1 (
  call maze turn_left
  goto step
)
call maze can_move
if not errorlevel 1 goto step
call maze can_turn_right
if not errorlevel 1 (
  call maze turn_right
  goto step
)
call maze turn_left
call maze turn_left

:step
call maze move
goto next_step
