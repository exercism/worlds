;;; main.el --- Solve the maze  -*- lexical-binding: t; -*-

(require 'maze)

(defun walk (steps)
  (dotimes (_ steps)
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
