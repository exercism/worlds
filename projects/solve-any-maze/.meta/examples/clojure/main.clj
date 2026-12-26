(ns main
  (:require [maze :refer :all]))

(defn turn-around []
  (turn-left)
  (turn-left))

(loop []
  (cond
    (can-turn-left?) (turn-left)
    ;; Keep going straight.
    (can-move?) nil
    (can-turn-right?) (turn-right)
    :else (turn-around))
  (move)
  (recur))
