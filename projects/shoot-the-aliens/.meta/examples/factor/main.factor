USING: kernel math sequences ;
FROM: space-invaders => move-left move-right shoot alien-above? ;
IN: main

: advance ( n -- )
    [ move-right ] times
    shoot ;

{ 1 2 3 3 } [ advance ] each
