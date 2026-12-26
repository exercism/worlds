fun main() {
    for (steps in listOf(1, 2, 3, 3)) {
        repeat(steps) {
            moveRight()
        }
        shoot()
    }
}
