(module
  (import "space_invaders" "move_right" (func $move_right))
  (import "space_invaders" "shoot" (func $shoot))
  (import "space_invaders" "is_alien_above" (func $is_alien_above (result i32)))

  (func (export "main")
    (loop $scan
      (if (call $is_alien_above)
        (then
          (call $shoot)
        )
        (else
          (call $move_right)
        )
      )
      (br $scan)
    )
  )
)
