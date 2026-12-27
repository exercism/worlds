(import (space-invaders))

(for-each
 (lambda (steps)
   (do ((i 0 (+ i 1))) ((= i steps))
     (move-right))
   (shoot))
 '(1 2 3 3))
