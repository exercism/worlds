(defpackage :main
  (:use :cl :space-invaders))

(in-package :main)

(dolist (steps '(1 2 3 3))
  (dotimes (i steps)
    (move-right))
  (shoot))
