include file("space-invaders.arr")

for each(steps from [list: 1, 2, 3, 3]) block:
  for each(i from range(0, steps)):
    move-right()
  end
  shoot()
end
