;; Call this module's functions from main.lfe, as in (maze:move).
;; Each function has a twin that ends in -at and takes the line of the call.
;; The build writes the twin in place of each call in your code, so every call carries its line.
(defmodule maze
  (export all))

;; Moves the character one cell forward.
(defun move ()
  (move-at 0))

(defun move-at (line)
  (interop:exec "move" line (list) 'none))

;; Turns the character 90 degrees to its left.
(defun turn-left ()
  (turn-left-at 0))

(defun turn-left-at (line)
  (interop:exec "turn_left" line (list) 'none))

;; Turns the character 90 degrees to its right.
(defun turn-right ()
  (turn-right-at 0))

(defun turn-right-at (line)
  (interop:exec "turn_right" line (list) 'none))

;; Says whether the cell ahead of the character is free.
(defun can-move? ()
  (can-move?-at 0))

(defun can-move?-at (line)
  (interop:exec "can_move" line (list) 'boolean))

;; Says whether the cell to the character's left is free.
(defun can-turn-left? ()
  (can-turn-left?-at 0))

(defun can-turn-left?-at (line)
  (interop:exec "can_turn_left" line (list) 'boolean))

;; Says whether the cell to the character's right is free.
(defun can-turn-right? ()
  (can-turn-right?-at 0))

(defun can-turn-right?-at (line)
  (interop:exec "can_turn_right" line (list) 'boolean))
