import 'space_invaders.dart';

void main() {
  while (true) {
    while (isAlienAbove()) {
      shoot();
    }
    moveRight();
  }
}
