program Main;

{$mode ObjFPC}{$H+}

uses Maze;

begin
  while True do
  begin
    if CanTurnLeft then
      TurnLeft
    else if CanMove then
    begin
      // Keep going straight.
    end
    else if CanTurnRight then
      TurnRight
    else
    begin
      TurnLeft;
      TurnLeft;
    end;

    Move;
  end;
end.
