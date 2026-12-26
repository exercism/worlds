-module(main).
-export([main/0]).
-include("space_invaders.hrl").

main() ->
    case is_alien_above() of
        true -> shoot();
        false -> move_right()
    end,
    main().
