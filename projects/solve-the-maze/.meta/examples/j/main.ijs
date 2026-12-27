coinsert 'maze'

walk =: {{
  for. i. y do.
    move ''
  end.
}}

main =: {{
  walk 2
  turn_left ''
  walk 2
  turn_left ''
  walk 2
  turn_right ''
  walk 2
  turn_right ''
  walk 6
  turn_left ''
  walk 2
}}
