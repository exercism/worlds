public function main() {
    while true {
        while isAlienAbove() {
            shoot();
        }
        moveRight();
    }
}
