%% Include this file in main.erl to call the world's functions.
%% The parse transform turns each call into a call to interop:exec/4 that carries its line.
-compile({parse_transform, interop}).
-interop_functions([
    %% Moves the character one cell forward.
    {move, 0, none},
    %% Turns the character 90 degrees to its left.
    {turn_left, 0, none},
    %% Turns the character 90 degrees to its right.
    {turn_right, 0, none},
    %% Says whether the cell ahead of the character is free.
    {can_move, 0, boolean},
    %% Says whether the cell to the character's left is free.
    {can_turn_left, 0, boolean},
    %% Says whether the cell to the character's right is free.
    {can_turn_right, 0, boolean}
]).
