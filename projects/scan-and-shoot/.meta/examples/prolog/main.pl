:- use_module(space_invaders).

main :-
    clear_column,
    move_right,
    main.

clear_column :-
    is_alien_above,
    !,
    shoot,
    clear_column.
clear_column.
