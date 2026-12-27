(defmodule main
  (export (main 0)))

(defun main ()
  (walk 2)
  (maze:turn-left)
  (walk 2)
  (maze:turn-left)
  (walk 2)
  (maze:turn-right)
  (walk 2)
  (maze:turn-right)
  (walk 6)
  (maze:turn-left)
  (walk 2))

(defun walk
  ((0) 'ok)
  ((steps)
   (maze:move)
   (walk (- steps 1))))
