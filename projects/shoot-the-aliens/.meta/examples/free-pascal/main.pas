program Main;

{$mode ObjFPC}{$H+}

uses SpaceInvaders;

const
  Steps: array[1..4] of Integer = (1, 2, 3, 3);

var
  Count, I: Integer;

begin
  for Count in Steps do
  begin
    for I := 1 to Count do
      MoveRight;
    Shoot;
  end;
end.
