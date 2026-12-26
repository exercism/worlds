-module(main).
-export([main/0]).
-include("maze.hrl").

main() ->
    case {can_turn_left(), can_move(), can_turn_right()} of
        {true, _, _} -> turn_left();
        %% Keep going straight.
        {_, true, _} -> ok;
        {_, _, true} -> turn_right();
        _ -> turn_around()
    end,
    move(),
    main().

turn_around() ->
    turn_left(),
    turn_left().
