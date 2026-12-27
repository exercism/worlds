coinsert 'spaceInvaders'

main =: {{
  for_steps. 1 2 3 3 do.
    for. i. steps do.
      move_right ''
    end.
    shoot ''
  end.
}}
