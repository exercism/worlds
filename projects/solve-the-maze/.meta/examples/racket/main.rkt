#lang racket
(require "maze.rkt")

(define (walk steps)
  (for ([_ steps])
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
