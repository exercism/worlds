USING: combinators kernel ;
FROM: maze => move turn-left turn-right can-move? can-turn-left? can-turn-right? ;
IN: main

: choose-direction ( -- )
    {
        { [ can-turn-left? ] [ turn-left ] }
        ! Keep going straight.
        { [ can-move? ] [ ] }
        { [ can-turn-right? ] [ turn-right ] }
        [ turn-left turn-left ]
    } cond ;

[ choose-direction move t ] loop
