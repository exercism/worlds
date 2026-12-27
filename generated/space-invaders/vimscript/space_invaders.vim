execute 'source' fnameescape(expand('<sfile>:p:h') . '/interop.vim')

" Moves the laser cannon one position to the left.
function! MoveLeft() abort
  call interop#exec('move_left')
endfunction

" Moves the laser cannon one position to the right.
function! MoveRight() abort
  call interop#exec('move_right')
endfunction

" Fires the laser upwards.
function! Shoot() abort
  call interop#exec('shoot')
endfunction

" Says whether an alien is above the laser cannon.
function! IsAlienAbove() abort
  return interop#exec('is_alien_above') ==# 'true'
endfunction
