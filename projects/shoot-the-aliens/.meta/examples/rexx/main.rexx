gaps = '1 2 3 3'
do i = 1 to words(gaps)
  do word(gaps, i)
    call move_right
  end
  call shoot
end
