import "space_invaders"

-- The world stops the program when every alien has been shot.
entry main (w: *world) : *world =
  loop w while true do
    let (w, alien) = is_alien_above w
    in if alien then shoot w else move_right w
