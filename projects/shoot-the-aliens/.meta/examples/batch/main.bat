@echo off
call space_invaders

for %%s in (1 2 3 3) do (
  for /l %%i in (1,1,%%s) do call space_invaders move_right
  call space_invaders shoot
)
