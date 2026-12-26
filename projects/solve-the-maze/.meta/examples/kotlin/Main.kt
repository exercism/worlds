fun walk(steps: Int) {
    repeat(steps) {
        move()
    }
}

fun main() {
    walk(2)
    turnLeft()
    walk(2)
    turnLeft()
    walk(2)
    turnRight()
    walk(2)
    turnRight()
    walk(6)
    turnLeft()
    walk(2)
}
