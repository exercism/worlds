(defmodule main
  (export (main 0)))

(defun main ()
  (cond
    ((maze:can-turn-left?) (maze:turn-left))
    ;; Keep going straight.
    ((maze:can-move?) 'ok)
    ((maze:can-turn-right?) (maze:turn-right))
    ('true (turn-around)))
  (maze:move)
  (main))

(defun turn-around ()
  (maze:turn-left)
  (maze:turn-left))
