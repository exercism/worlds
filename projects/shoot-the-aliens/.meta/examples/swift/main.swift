let steps = [1, 2, 3, 3]

for count in steps {
    for _ in 0..<count {
        moveRight()
    }
    shoot()
}
