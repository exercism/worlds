include maze.e

while 1 do
    if can_turn_left() then
        turn_left()
    elsif can_move() then
        -- Keep going straight.
    elsif can_turn_right() then
        turn_right()
    else
        turn_left()
        turn_left()
    end if

    move()
end while
