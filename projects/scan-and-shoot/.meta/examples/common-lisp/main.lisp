(defpackage :main
  (:use :cl :space-invaders))

(in-package :main)

(loop
  (loop while (alien-above-p)
        do (shoot))
  (move-right))
