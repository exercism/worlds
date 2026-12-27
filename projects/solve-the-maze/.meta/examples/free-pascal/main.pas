program Main;

{$mode ObjFPC}{$H+}

uses Maze;

procedure Walk(Steps: Integer);
var
  I: Integer;
begin
  for I := 1 to Steps do
    Move;
end;

begin
  Walk(2);
  TurnLeft;
  Walk(2);
  TurnLeft;
  Walk(2);
  TurnRight;
  Walk(2);
  TurnRight;
  Walk(6);
  TurnLeft;
  Walk(2);
end.
