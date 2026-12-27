(define-module (space-invaders)
  #:use-module (interop)
  #:export (move-left move-right shoot alien-above?))

;; Each function is a macro, so that a call carries the line of the code that makes it.
;; The name on its own is a function, so it can be passed as a value.
(define-syntax define-world-function
  (syntax-rules ()
    ((_ name (arg ...) call convert)
     (define-syntax name
       (lambda (stx)
         (with-syntax ((line (source-line stx)))
           (syntax-case stx ()
             ((_ arg ...) #'(convert (exec-interop call line arg ...)))
             (id (identifier? #'id) #'(lambda (arg ...) (convert (exec-interop call line arg ...)))))))))))

(define (true? reply) (string=? reply "true"))
(define (nothing reply) (if #f #f))

;; Moves the laser cannon one position to the left.
(define-world-function move-left () "move_left" nothing)

;; Moves the laser cannon one position to the right.
(define-world-function move-right () "move_right" nothing)

;; Fires the laser upwards.
(define-world-function shoot () "shoot" nothing)

;; Says whether an alien is above the laser cannon.
(define-world-function alien-above? () "is_alien_above" true?)
