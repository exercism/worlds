(ns main
  (:require [space-invaders :refer :all]))

(loop []
  (while (alien-above?)
    (shoot))
  (move-right)
  (recur))
