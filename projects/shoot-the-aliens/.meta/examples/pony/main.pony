use "space_invaders"

actor Main
  new create(env: Env) =>
    let space_invaders = SpaceInvaders(env)

    for steps in [as USize: 1; 2; 3; 3].values() do
      var taken: USize = 0
      while taken < steps do
        space_invaders.move_right()
        taken = taken + 1
      end
      space_invaders.shoot()
    end
