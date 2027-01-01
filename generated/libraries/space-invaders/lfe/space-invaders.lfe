;; Call this module's functions from main.lfe, as in (space-invaders:move-left).
;; Each function has a twin that ends in -at and takes the line of the call.
;; The build writes the twin in place of each call in your code, so every call carries its line.
(defmodule space-invaders
  (export all))

;; Moves the laser cannon one position to the left.
(defun move-left ()
  (move-left-at 0))

(defun move-left-at (line)
  (interop:exec "move_left" line (list) 'none))

;; Moves the laser cannon one position to the right.
(defun move-right ()
  (move-right-at 0))

(defun move-right-at (line)
  (interop:exec "move_right" line (list) 'none))

;; Fires the laser upwards.
(defun shoot ()
  (shoot-at 0))

(defun shoot-at (line)
  (interop:exec "shoot" line (list) 'none))

;; Says whether an alien is above the laser cannon.
(defun alien-above? ()
  (alien-above?-at 0))

(defun alien-above?-at (line)
  (interop:exec "is_alien_above" line (list) 'boolean))
