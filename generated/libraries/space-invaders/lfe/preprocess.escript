#!/usr/bin/env escript
%% LFE gives a function no way to learn the line it was called from, and its compiler
%% keeps the line of each top-level form only.
%% So the test runner's build runs this script over its copy of the code before it compiles it.
%% Each of a world's functions has a twin that takes the line, such as (maze:move-at line),
%% and the script rewrites (maze:move) on line 7 into (maze:move-at 7).

main([Dir]) ->
    Files = [{File, read(File)} || File <- filelib:wildcard(filename:join(Dir, "*.lfe"))],
    Library = maps:from_list([{list_to_binary(filename:basename(File, ".lfe")), Names}
                              || {File, Source} <- Files,
                                 Names <- [twins(Source)],
                                 Names =/= []]),
    lists:foreach(
        fun({File, Source}) ->
            Module = list_to_binary(filename:basename(File, ".lfe")),
            case is_map_key(Module, Library) of
                true ->
                    ok;
                false ->
                    Names = maps:merge(qualified(Library), imports(File, Library)),
                    case iolist_to_binary(rewrite(Source, Names)) of
                        Source -> ok;
                        Rewritten -> ok = file:write_file(File, Rewritten)
                    end
            end
        end,
        Files).

read(File) ->
    {ok, Source} = file:read_file(File),
    Source.

%% The names of the functions in a module that have a twin.
twins(Source) ->
    case re:run(Source, "\\(defun\\s+(\\S+)-at\\s+\\(line[\\s)]", [global, {capture, [1], binary}]) of
        {match, Matches} -> lists:append(Matches);
        nomatch -> []
    end.

%% Each name a call can be written with, and the twin to write in its place.
qualified(Library) ->
    maps:from_list([{<<Module/binary, ":", Function/binary>>, twin(Module, Function)}
                    || Module := Functions <- Library, Function <- Functions]).

%% The names that the file's defmodule imports from a world's module, as in
%% (import (from maze (move 0)) (rename maze ((turn-left 0) left))).
%% It needs LFE's own reader. Without it, or if the file doesn't parse, there are none.
imports(File, Library) ->
    try lfe_io:parse_file(File) of
        {ok, Forms} ->
            maps:from_list([{Local, twin(Module, Function)}
                            || {[defmodule, _ | Attributes], _} <- Forms,
                               [import | Specs] <- Attributes,
                               [Kind, ModuleName | Items] <- Specs,
                               {FunctionName, LocalName} <- imported(Kind, Items),
                               Module <- [atom_to_binary(ModuleName)],
                               Function <- [atom_to_binary(FunctionName)],
                               Local <- [atom_to_binary(LocalName)],
                               lists:member(Function, maps:get(Module, Library, []))]);
        _ ->
            #{}
    catch
        _:_ -> #{}
    end.

imported(from, Items) -> [{Function, Function} || [Function, _Arity] <- Items];
imported(rename, Items) -> [{Function, Local} || [[Function, _Arity], Local] <- Items];
imported(_, _) -> [].

twin(Module, Function) ->
    <<Module/binary, ":", Function/binary, "-at">>.

%% Copies the code, and writes the twin in place of a name that comes straight after a ( or a [.
%% Comments, strings and characters are copied as they are, and so is a quoted list such as '(move).
%% Nothing inside a defmodule is rewritten, because its import lists look like calls.
%% The state says whether the last thing copied was a ( or a [ that can start a call,
%% how many lists are open, and how many were open inside the defmodule that is being copied.
rewrite(Source, Names) ->
    rewrite(Source, 1, {false, 0, none}, Names).

rewrite(<<>>, _Line, _State, _Names) ->
    [];
rewrite(<<$\n, Rest/binary>>, Line, State, Names) ->
    [$\n | rewrite(Rest, Line + 1, State, Names)];
rewrite(<<Char, Rest/binary>>, Line, State, Names) when Char =:= $\s; Char =:= $\t; Char =:= $\r ->
    [Char | rewrite(Rest, Line, State, Names)];
rewrite(<<$;, _/binary>> = Source, Line, State, Names) ->
    [Comment | _] = binary:split(Source, <<"\n">>),
    copy(byte_size(Comment), Source, Line, State, Names);
rewrite(<<"#|", Rest/binary>> = Source, Line, State, Names) ->
    copy(2 + until(Rest, <<"|#">>), Source, Line, State, Names);
rewrite(<<"#\\x", Rest/binary>> = Source, Line, State, Names) ->
    %% A character can be written as a number that ends in a ;, as in #\x41;.
    case re:run(Rest, "^[0-9a-fA-F]+;", [{capture, first, index}]) of
        {match, [{0, Length}]} -> copy(3 + Length, Source, Line, other(State), Names);
        nomatch -> copy(3, Source, Line, other(State), Names)
    end;
rewrite(<<"#\\", Rest/binary>> = Source, Line, State, Names) ->
    Length = case Rest of
                 <<Char/utf8, _/binary>> -> byte_size(<<Char/utf8>>);
                 _ -> min(1, byte_size(Rest))
             end,
    copy(2 + Length, Source, Line, other(State), Names);
rewrite(<<"\"\"\"", Rest/binary>> = Source, Line, State, Names) ->
    copy(3 + until(Rest, <<"\"\"\"">>), Source, Line, other(State), Names);
rewrite(<<$", Rest/binary>> = Source, Line, State, Names) ->
    copy(1 + quoted(Rest, $", 0), Source, Line, other(State), Names);
rewrite(<<$|, Rest/binary>> = Source, Line, State, Names) ->
    copy(1 + quoted(Rest, $|, 0), Source, Line, other(State), Names);
rewrite(<<$', Char, Rest/binary>>, Line, State, Names) when Char =:= $(; Char =:= $[ ->
    [$', Char | rewrite(Rest, Line, other(open(State)), Names)];
rewrite(<<Char, Rest/binary>>, Line, State, Names) when Char =:= $(; Char =:= $[ ->
    [Char | rewrite(Rest, Line, open(State), Names)];
rewrite(<<Char, Rest/binary>>, Line, State, Names) when Char =:= $); Char =:= $] ->
    [Char | rewrite(Rest, Line, close(State), Names)];
rewrite(<<Char, Rest/binary>>, Line, State, Names)
  when Char =:= ${; Char =:= $}; Char =:= $'; Char =:= $`; Char =:= $, ->
    [Char | rewrite(Rest, Line, other(State), Names)];
rewrite(Source, Line, {Open, Depth, Module} = State, Names) ->
    Length = word(Source, 0),
    <<Word:Length/binary, Rest/binary>> = Source,
    case {Rest, Names} of
        %% A tuple, a binary or a map, as in #(move 1), holds data and not a call.
        {<<$(, Rest1/binary>>, _} when binary_part(Word, 0, 1) =:= <<"#">> ->
            [Word, $( | rewrite(Rest1, Line, other(open(State)), Names)];
        _ when Open, Module =:= none, Word =:= <<"defmodule">> ->
            [Word | rewrite(Rest, Line, {false, Depth, Depth}, Names)];
        {_, #{Word := Twin}} when Open, Module =:= none ->
            [Twin, $\s, integer_to_binary(Line) | rewrite(Rest, Line, other(State), Names)];
        _ ->
            [Word | rewrite(Rest, Line, other(State), Names)]
    end.

open({_Open, Depth, Module}) -> {true, Depth + 1, Module}.

close({_Open, Depth, Module}) when Module =/= none, Depth =< Module -> {false, Depth - 1, none};
close({_Open, Depth, Module}) -> {false, Depth - 1, Module}.

other({_Open, Depth, Module}) -> {false, Depth, Module}.

copy(Length, Source, Line, State, Names) ->
    <<Text:Length/binary, Rest/binary>> = Source,
    [Text | rewrite(Rest, Line + length(binary:matches(Text, <<"\n">>)), State, Names)].

%% The length of the text up to the end of the first End, or of all of it.
until(Source, End) ->
    case binary:match(Source, End) of
        {Start, Length} -> Start + Length;
        nomatch -> byte_size(Source)
    end.

%% The length of the rest of a string or a quoted symbol, with the character that ends it.
quoted(<<$\\, _, Rest/binary>>, End, Length) -> quoted(Rest, End, Length + 2);
quoted(<<End, _/binary>>, End, Length) -> Length + 1;
quoted(<<_, Rest/binary>>, End, Length) -> quoted(Rest, End, Length + 1);
quoted(<<>>, _End, Length) -> Length.

%% The length of a name or a number: everything up to a character that ends one.
word(<<Char, Rest/binary>>, Length)
  when Char =/= $\s, Char =/= $\t, Char =/= $\r, Char =/= $\n, Char =/= $(, Char =/= $), Char =/= $[,
       Char =/= $], Char =/= ${, Char =/= $}, Char =/= $", Char =/= $;, Char =/= $', Char =/= $`,
       Char =/= $,, Char =/= $| ->
    word(Rest, Length + 1);
word(_, 0) -> 1;
word(_, Length) -> Length.
