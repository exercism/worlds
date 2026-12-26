package main

func walk(steps int) {
	for i := 0; i < steps; i++ {
		move()
	}
}

func main() {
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
