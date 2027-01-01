-module(main).
-export([main/0]).
-include("maze.hrl").

main() ->
    %% Write your solution here.
    move(),
    move(),
    turn_left().
