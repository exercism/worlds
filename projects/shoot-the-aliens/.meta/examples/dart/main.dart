import 'space_invaders.dart';

void main() {
  for (final steps in [1, 2, 3, 3]) {
    for (var i = 0; i < steps; i++) {
      moveRight();
    }
    shoot();
  }
}
