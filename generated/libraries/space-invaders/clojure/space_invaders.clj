(ns space-invaders
  (:require [interop]))

;; Each function is a macro, so that a call carries the line of the code that makes it.

(defmacro move-left []
  `(do (interop/exec "move_left" ~(:line (meta &form))) nil))

(defmacro move-right []
  `(do (interop/exec "move_right" ~(:line (meta &form))) nil))

(defmacro shoot []
  `(do (interop/exec "shoot" ~(:line (meta &form))) nil))

(defmacro alien-above? []
  `(= "true" (interop/exec "is_alien_above" ~(:line (meta &form)))))
