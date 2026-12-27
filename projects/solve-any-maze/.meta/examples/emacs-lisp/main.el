;;; main.el --- Solve any maze  -*- lexical-binding: t; -*-

(require 'maze)

(defun turn-around ()
  (turn-left)
  (turn-left))

(while t
  (cond ((can-turn-left-p) (turn-left))
        ;; Keep going straight.
        ((can-move-p))
        ((can-turn-right-p) (turn-right))
        (t (turn-around)))
  (move))
