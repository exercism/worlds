:- use_module(maze).

main :-
    walk(2),
    turn_left,
    walk(2),
    turn_left,
    walk(2),
    turn_right,
    walk(2),
    turn_right,
    walk(6),
    turn_left,
    walk(2).

walk(0).
walk(Steps) :-
    Steps > 0,
    move,
    Remaining is Steps - 1,
    walk(Remaining).
