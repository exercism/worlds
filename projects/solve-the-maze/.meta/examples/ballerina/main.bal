function walk(int steps) {
    foreach int i in 0 ..< steps {
        move();
    }
}

public function main() {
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
