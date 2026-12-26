source ./space_invaders.sh

while true; do
  while is_alien_above; do
    shoot
  done
  move_right
done
