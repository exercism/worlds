USING: interop kernel math.parser ;
IN: space-invaders

! Moves the laser cannon one position to the left.
! ( -- )
SYNTAX: move-left "move_left" 0 [ drop ] add-call ;

! Moves the laser cannon one position to the right.
! ( -- )
SYNTAX: move-right "move_right" 0 [ drop ] add-call ;

! Fires the laser upwards.
! ( -- )
SYNTAX: shoot "shoot" 0 [ drop ] add-call ;

! Says whether an alien is above the laser cannon.
! ( -- ? )
SYNTAX: alien-above? "is_alien_above" 0 [ "true" = ] add-call ;
