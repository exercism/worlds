;;; main.el --- Scan and shoot  -*- lexical-binding: t; -*-

(require 'space-invaders)

(while t
  (while (alien-above-p)
    (shoot))
  (move-right))
