(defpackage :main
  (:use :cl :maze))

(in-package :main)

(defun walk (steps)
  (dotimes (i steps)
    (move)))

(walk 2)
(turn-left)
(walk 2)
(turn-left)
(walk 2)
(turn-right)
(walk 2)
(turn-right)
(walk 6)
(turn-left)
(walk 2)
