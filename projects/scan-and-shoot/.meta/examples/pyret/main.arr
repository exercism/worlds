include file("space-invaders.arr")

fun clear-column():
  when is-alien-above() block:
    shoot()
    clear-column()
  end
end

# Pyret has no loops that run forever, so the function calls itself.
# The run ends when the last alien is shot.
fun sweep() block:
  clear-column()
  move-right()
  sweep()
end

sweep()
