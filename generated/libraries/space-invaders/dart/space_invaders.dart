import 'interop.dart';

/// Moves the laser cannon one position to the left.
void moveLeft() {
  Interop.exec('move_left');
}

/// Moves the laser cannon one position to the right.
void moveRight() {
  Interop.exec('move_right');
}

/// Fires the laser upwards.
void shoot() {
  Interop.exec('shoot');
}

/// Says whether an alien is above the laser cannon.
bool isAlienAbove() {
  return Interop.exec('is_alien_above') == 'true';
}
