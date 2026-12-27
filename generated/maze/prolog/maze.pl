:- module(maze, [
    move/0,
    turn_left/0,
    turn_right/0,
    can_move/0,
    can_turn_left/0,
    can_turn_right/0
]).
:- use_module(interop).

interop:world(maze).

% Moves the character one cell forward.
move :-
    interop:exec(move, [], _).

% Turns the character 90 degrees to its left.
turn_left :-
    interop:exec(turn_left, [], _).

% Turns the character 90 degrees to its right.
turn_right :-
    interop:exec(turn_right, [], _).

% Says whether the cell ahead of the character is free.
% It succeeds if the answer is yes and fails if the answer is no.
can_move :-
    interop:exec(can_move, [], "true").

% Says whether the cell to the character's left is free.
% It succeeds if the answer is yes and fails if the answer is no.
can_turn_left :-
    interop:exec(can_turn_left, [], "true").

% Says whether the cell to the character's right is free.
% It succeeds if the answer is yes and fails if the answer is no.
can_turn_right :-
    interop:exec(can_turn_right, [], "true").

