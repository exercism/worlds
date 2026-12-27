(module
  (import "maze" "move" (func $move))
  (import "maze" "turn_left" (func $turn_left))
  (import "maze" "turn_right" (func $turn_right))
  (import "maze" "can_move" (func $can_move (result i32)))
  (import "maze" "can_turn_left" (func $can_turn_left (result i32)))
  (import "maze" "can_turn_right" (func $can_turn_right (result i32)))

  (func (export "main")
    (loop $next_cell
      (if (call $can_turn_left)
        (then
          (call $turn_left)
        )
        (else
          (if (i32.eqz (call $can_move))
            (then
              (if (call $can_turn_right)
                (then
                  (call $turn_right)
                )
                (else
                  ;; A dead end, so turn around.
                  (call $turn_left)
                  (call $turn_left)
                )
              )
            )
          )
        )
      )
      (call $move)
      (br $next_cell)
    )
  )
)
