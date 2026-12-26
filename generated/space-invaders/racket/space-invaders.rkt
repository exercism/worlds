#lang racket/base
(require (for-syntax racket/base) "interop.rkt")
(provide move-left move-right shoot alien-above?)

;; Each function is a macro, so that a call carries the line of the code that makes it.
;; The name on its own is a function, so it can be passed as a value.
(define-syntax-rule (define-world-function name (arg ...) call convert)
  (define-syntax (name stx)
    (with-syntax ([line (or (syntax-line stx) 0)])
      (syntax-case stx ()
        [(_ arg ...) #'(convert (exec-interop call line arg ...))]
        [_ (identifier? stx) #'(lambda (arg ...) (convert (exec-interop call line arg ...)))]))))

(define (true? reply) (string=? reply "true"))

;; Moves the laser cannon one position to the left.
(define-world-function move-left () "move_left" void)

;; Moves the laser cannon one position to the right.
(define-world-function move-right () "move_right" void)

;; Fires the laser upwards.
(define-world-function shoot () "shoot" void)

;; Says whether an alien is above the laser cannon.
(define-world-function alien-above? () "is_alien_above" true?)
