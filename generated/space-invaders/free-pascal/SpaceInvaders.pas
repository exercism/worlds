unit SpaceInvaders;

{$mode ObjFPC}{$H+}

interface

// Moves the laser cannon one position to the left.
procedure MoveLeft;

// Moves the laser cannon one position to the right.
procedure MoveRight;

// Fires the laser upwards.
procedure Shoot;

// Says whether an alien is above the laser cannon.
function IsAlienAbove: Boolean;

implementation

uses Interop;

// Each function passes its own frame, and the interop layer reads from it the line of the code that called the function.

procedure MoveLeft;
begin
  Interop.Exec('move_left', get_frame, []);
end;

procedure MoveRight;
begin
  Interop.Exec('move_right', get_frame, []);
end;

procedure Shoot;
begin
  Interop.Exec('shoot', get_frame, []);
end;

function IsAlienAbove: Boolean;
begin
  Result := Interop.Exec('is_alien_above', get_frame, []) = 'true';
end;

end.
