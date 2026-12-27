coinsert 'spaceInvaders'

main =: {{
  while. 1 do.
    while. is_alien_above '' do.
      shoot ''
    end.
    move_right ''
  end.
}}
