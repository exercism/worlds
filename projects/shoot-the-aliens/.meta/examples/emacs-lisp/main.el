;;; main.el --- Shoot the aliens  -*- lexical-binding: t; -*-

(require 'space-invaders)

(dolist (steps '(1 2 3 3))
  (dotimes (_ steps)
    (move-right))
  (shoot))
