-module(main).
-export([main/0]).
-include("space_invaders.hrl").

main() ->
    lists:foreach(
        fun(Steps) ->
            [move_right() || _ <- lists:seq(1, Steps)],
            shoot()
        end,
        [1, 2, 3, 3]
    ).
