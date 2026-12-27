public function main() {
    foreach int steps in [1, 2, 3, 3] {
        foreach int i in 0 ..< steps {
            moveRight();
        }
        shoot();
    }
}
