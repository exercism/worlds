-module(main).
-export([main/0]).
-include("maze.hrl").

main() ->
    walk(2),
    turn_left(),
    walk(2),
    turn_left(),
    walk(2),
    turn_right(),
    walk(2),
    turn_right(),
    walk(6),
    turn_left(),
    walk(2).

walk(0) ->
    ok;
walk(Steps) ->
    move(),
    walk(Steps - 1).
