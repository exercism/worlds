unit Maze;

{$mode ObjFPC}{$H+}

interface

// Moves the character one cell forward.
procedure Move;

// Turns the character 90 degrees to its left.
procedure TurnLeft;

// Turns the character 90 degrees to its right.
procedure TurnRight;

// Says whether the cell ahead of the character is free.
function CanMove: Boolean;

// Says whether the cell to the character's left is free.
function CanTurnLeft: Boolean;

// Says whether the cell to the character's right is free.
function CanTurnRight: Boolean;

implementation

uses Interop;

// Each function passes its own frame, and the interop layer reads from it the line of the code that called the function.

procedure Move;
begin
  Interop.Exec('move', get_frame, []);
end;

procedure TurnLeft;
begin
  Interop.Exec('turn_left', get_frame, []);
end;

procedure TurnRight;
begin
  Interop.Exec('turn_right', get_frame, []);
end;

function CanMove: Boolean;
begin
  Result := Interop.Exec('can_move', get_frame, []) = 'true';
end;

function CanTurnLeft: Boolean;
begin
  Result := Interop.Exec('can_turn_left', get_frame, []) = 'true';
end;

function CanTurnRight: Boolean;
begin
  Result := Interop.Exec('can_turn_right', get_frame, []) = 'true';
end;

end.
