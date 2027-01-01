(module
  (import "space_invaders" "move_left" (func $move_left))
  (import "space_invaders" "move_right" (func $move_right))
  (import "space_invaders" "shoot" (func $shoot))
  (import "space_invaders" "is_alien_above" (func $is_alien_above (result i32)))

  (func (export "main")
    ;; Write your solution here.
    (call $move_right)
  )
)
