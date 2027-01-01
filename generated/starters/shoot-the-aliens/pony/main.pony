use "space_invaders"

actor Main
  new create(env: Env) =>
    let space_invaders = SpaceInvaders(env)

    // Write your solution here.
    space_invaders.move_right()
