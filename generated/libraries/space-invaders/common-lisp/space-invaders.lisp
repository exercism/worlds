(defpackage :space-invaders
  (:use :cl)
  (:export
   :move-left
   :move-right
   :shoot
   :alien-above-p))

(in-package :space-invaders)

(interop:define-call move-left "move_left" ())
(interop:define-call move-right "move_right" ())
(interop:define-call shoot "shoot" ())
(interop:define-call alien-above-p "is_alien_above" () :boolean)

;; A program that defines its own function with one of these names gets an error.
(sb-ext:lock-package :space-invaders)
