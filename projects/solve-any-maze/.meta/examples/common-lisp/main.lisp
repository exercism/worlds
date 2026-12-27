(defpackage :main
  (:use :cl :maze))

(in-package :main)

(defun turn-around ()
  (turn-left)
  (turn-left))

(loop
  (cond ((can-turn-left-p) (turn-left))
        ;; Keep going straight.
        ((can-move-p))
        ((can-turn-right-p) (turn-right))
        (t (turn-around)))
  (move))
