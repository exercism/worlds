(module
  (import "maze" "move" (func $move))
  (import "maze" "turn_left" (func $turn_left))
  (import "maze" "turn_right" (func $turn_right))
  (import "maze" "can_move" (func $can_move (result i32)))
  (import "maze" "can_turn_left" (func $can_turn_left (result i32)))
  (import "maze" "can_turn_right" (func $can_turn_right (result i32)))

  (func (export "main")
    ;; Write your solution here.
    (call $move)
    (call $move)
    (call $turn_left)
  )
)
