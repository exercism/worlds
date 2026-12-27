import static Maze.*

def walk(int steps) {
    steps.times { move() }
}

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
