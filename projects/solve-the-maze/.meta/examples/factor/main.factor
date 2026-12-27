USING: kernel math ;
FROM: maze => move turn-left turn-right can-move? can-turn-left? can-turn-right? ;
IN: main

: walk ( n -- )
    [ move ] times ;

2 walk
turn-left
2 walk
turn-left
2 walk
turn-right
2 walk
turn-right
6 walk
turn-left
2 walk
