execute 'source' fnameescape(expand('<sfile>:p:h') . '/interop.vim')

" Moves the character one cell forward.
function! Move() abort
  call interop#exec('move')
endfunction

" Turns the character 90 degrees to its left.
function! TurnLeft() abort
  call interop#exec('turn_left')
endfunction

" Turns the character 90 degrees to its right.
function! TurnRight() abort
  call interop#exec('turn_right')
endfunction

" Says whether the cell ahead of the character is free.
function! CanMove() abort
  return interop#exec('can_move') ==# 'true'
endfunction

" Says whether the cell to the character's left is free.
function! CanTurnLeft() abort
  return interop#exec('can_turn_left') ==# 'true'
endfunction

" Says whether the cell to the character's right is free.
function! CanTurnRight() abort
  return interop#exec('can_turn_right') ==# 'true'
endfunction
