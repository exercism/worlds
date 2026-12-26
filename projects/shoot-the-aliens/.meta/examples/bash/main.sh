source ./space_invaders.sh

for steps in 1 2 3 3; do
  for ((i = 0; i < steps; i++)); do
    move_right
  done
  shoot
done
