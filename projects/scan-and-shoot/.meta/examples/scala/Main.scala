@main def main(): Unit =
  while true do
    while isAlienAbove() do
      shoot()
    moveRight()
