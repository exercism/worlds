import 'maze.dart';

void walk(int steps) {
  for (var i = 0; i < steps; i++) {
    move();
  }
}

void main() {
  walk(2);
  turnLeft();
  walk(2);
  turnLeft();
  walk(2);
  turnRight();
  walk(2);
  turnRight();
  walk(6);
  turnLeft();
  walk(2);
}
