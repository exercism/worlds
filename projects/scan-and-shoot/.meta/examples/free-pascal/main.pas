program Main;

{$mode ObjFPC}{$H+}

uses SpaceInvaders;

begin
  while True do
  begin
    while IsAlienAbove do
      Shoot;
    MoveRight;
  end;
end.
