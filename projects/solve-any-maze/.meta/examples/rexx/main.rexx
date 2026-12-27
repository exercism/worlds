do forever
  select
    when can_turn_left() then call turn_left
    when can_move() then nop /* Keep going straight. */
    when can_turn_right() then call turn_right
    otherwise
      call turn_left
      call turn_left
  end

  call move
end
