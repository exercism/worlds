:- use_module(maze).

main :-
    choose_direction,
    move,
    main.

choose_direction :-
    can_turn_left,
    !,
    turn_left.
choose_direction :-
    % Keep going straight.
    can_move,
    !.
choose_direction :-
    can_turn_right,
    !,
    turn_right.
choose_direction :-
    turn_left,
    turn_left.
