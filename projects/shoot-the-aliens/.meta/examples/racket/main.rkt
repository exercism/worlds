#lang racket
(require "space-invaders.rkt")

(for ([steps '(1 2 3 3)])
  (for ([_ steps])
    (move-right))
  (shoot))
