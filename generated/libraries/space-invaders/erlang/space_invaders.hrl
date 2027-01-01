%% Include this file in main.erl to call the world's functions.
%% The parse transform turns each call into a call to interop:exec/4 that carries its line.
-compile({parse_transform, interop}).
-interop_functions([
    %% Moves the laser cannon one position to the left.
    {move_left, 0, none},
    %% Moves the laser cannon one position to the right.
    {move_right, 0, none},
    %% Fires the laser upwards.
    {shoot, 0, none},
    %% Says whether an alien is above the laser cannon.
    {is_alien_above, 0, boolean}
]).
