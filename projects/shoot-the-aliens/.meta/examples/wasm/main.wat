(module
  (import "space_invaders" "move_right" (func $move_right))
  (import "space_invaders" "shoot" (func $shoot))

  (func $move_and_shoot (param $steps i32)
    (loop $step
      (if (local.get $steps)
        (then
          (call $move_right)
          (local.set $steps (i32.sub (local.get $steps) (i32.const 1)))
          (br $step)
        )
      )
    )
    (call $shoot)
  )

  (func (export "main")
    (call $move_and_shoot (i32.const 1))
    (call $move_and_shoot (i32.const 2))
    (call $move_and_shoot (i32.const 3))
    (call $move_and_shoot (i32.const 3))
  )
)
