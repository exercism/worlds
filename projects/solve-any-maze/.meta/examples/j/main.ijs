coinsert 'maze'

main =: {{
  while. 1 do.
    if. can_turn_left '' do.
      turn_left ''
    elseif. can_move '' do.
      NB. Keep going straight.
    elseif. can_turn_right '' do.
      turn_right ''
    else.
      turn_left ''
      turn_left ''
    end.

    move ''
  end.
}}
