(import (maze))

(define (turn-around)
  (turn-left)
  (turn-left))

(let loop ()
  (cond
   ((can-turn-left?) (turn-left))
   ;; Keep going straight.
   ((can-move?) #t)
   ((can-turn-right?) (turn-right))
   (else (turn-around)))
  (move)
  (loop))
