USING: interop kernel math.parser ;
IN: maze

! Moves the character one cell forward.
! ( -- )
SYNTAX: move "move" 0 [ drop ] add-call ;

! Turns the character 90 degrees to its left.
! ( -- )
SYNTAX: turn-left "turn_left" 0 [ drop ] add-call ;

! Turns the character 90 degrees to its right.
! ( -- )
SYNTAX: turn-right "turn_right" 0 [ drop ] add-call ;

! Says whether the cell ahead of the character is free.
! ( -- ? )
SYNTAX: can-move? "can_move" 0 [ "true" = ] add-call ;

! Says whether the cell to the character's left is free.
! ( -- ? )
SYNTAX: can-turn-left? "can_turn_left" 0 [ "true" = ] add-call ;

! Says whether the cell to the character's right is free.
! ( -- ? )
SYNTAX: can-turn-right? "can_turn_right" 0 [ "true" = ] add-call ;
