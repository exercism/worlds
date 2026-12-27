@echo off
call space_invaders

:scan
call space_invaders is_alien_above
if not errorlevel 1 (
  call space_invaders shoot
  goto scan
)
call space_invaders move_right
goto scan
