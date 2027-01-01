/* The test runner adds this file after your code, so your program can call these routines with no import. */
/* Rexx sets SIGL to the line of a call, and each routine passes it on. */

/* Moves the laser cannon one position to the left. */
move_left: procedure expose sigl; interop_line = sigl
  return exec_interop('move_left', interop_line)

/* Moves the laser cannon one position to the right. */
move_right: procedure expose sigl; interop_line = sigl
  return exec_interop('move_right', interop_line)

/* Fires the laser upwards. */
shoot: procedure expose sigl; interop_line = sigl
  return exec_interop('shoot', interop_line)

/* Says whether an alien is above the laser cannon. */
is_alien_above: procedure expose sigl; interop_line = sigl
  return exec_interop('is_alien_above', interop_line) == 'true'

