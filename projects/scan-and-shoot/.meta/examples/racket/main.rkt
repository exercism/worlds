#lang racket
(require "space-invaders.rkt")

(define (clear-column)
  (when (alien-above?)
    (shoot)
    (clear-column)))

(let loop ()
  (clear-column)
  (move-right)
  (loop))
