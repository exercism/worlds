(ns main
  (:require [maze :refer :all]))

(defn walk [steps]
  (dotimes [_ steps]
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
