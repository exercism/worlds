(defmodule main
  (export (main 0)))

(defun main ()
  (lists:foreach
    (lambda (steps)
      (lists:foreach
        (lambda (_) (space-invaders:move-right))
        (lists:seq 1 steps))
      (space-invaders:shoot))
    '(1 2 3 3)))
