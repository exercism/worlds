:- module(space_invaders, [
    move_left/0,
    move_right/0,
    shoot/0,
    is_alien_above/0
]).
:- use_module(interop).

interop:world(space_invaders).

% Moves the laser cannon one position to the left.
move_left :-
    interop:exec(move_left, [], _).

% Moves the laser cannon one position to the right.
move_right :-
    interop:exec(move_right, [], _).

% Fires the laser upwards.
shoot :-
    interop:exec(shoot, [], _).

% Says whether an alien is above the laser cannon.
% It succeeds if the answer is yes and fails if the answer is no.
is_alien_above :-
    interop:exec(is_alien_above, [], "true").

