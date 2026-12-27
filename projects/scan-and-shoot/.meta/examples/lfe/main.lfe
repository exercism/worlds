(defmodule main
  (export (main 0)))

(defun main ()
  (if (space-invaders:alien-above?)
    (space-invaders:shoot)
    (space-invaders:move-right))
  (main))
