USING: kernel ;
FROM: space-invaders => move-left move-right shoot alien-above? ;
IN: main

: clear-column ( -- )
    [ alien-above? ] [ shoot ] while ;

[ clear-column move-right t ] loop
