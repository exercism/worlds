:- use_module(space_invaders).

main :-
    forall(member(Steps, [1, 2, 3, 3]),
           move_and_shoot(Steps)).

move_and_shoot(Steps) :-
    forall(between(1, Steps, _),
           move_right),
    shoot.
