use "space_invaders"

actor Main
  new create(env: Env) =>
    let space_invaders = SpaceInvaders(env)

    while true do
      while space_invaders.is_alien_above() do
        space_invaders.shoot()
      end
      space_invaders.move_right()
    end
