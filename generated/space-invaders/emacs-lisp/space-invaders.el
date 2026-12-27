;;; space-invaders.el --- The functions of the space-invaders world  -*- lexical-binding: t; -*-

(require 'interop)

(interop-define-call move-left "move_left" ())
(interop-define-call move-right "move_right" ())
(interop-define-call shoot "shoot" ())
(interop-define-call alien-above-p "is_alien_above" () boolean)

(provide 'space-invaders)
