(ns main
  (:require [space-invaders :refer :all]))

(doseq [steps [1 2 3 3]]
  (dotimes [_ steps]
    (move-right))
  (shoot))
