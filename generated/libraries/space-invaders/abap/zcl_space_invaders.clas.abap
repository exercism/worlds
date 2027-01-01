CLASS zcl_space_invaders DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    "! Moves the laser cannon one position to the left.
    CLASS-METHODS move_left.
    "! Moves the laser cannon one position to the right.
    CLASS-METHODS move_right.
    "! Fires the laser upwards.
    CLASS-METHODS shoot.
    "! Says whether an alien is above the laser cannon.
    CLASS-METHODS is_alien_above
      RETURNING VALUE(result) TYPE abap_bool.
ENDCLASS.

CLASS zcl_space_invaders IMPLEMENTATION.
  METHOD move_left.
    zcl_interop=>exec( name = `move_left` ).
  ENDMETHOD.

  METHOD move_right.
    zcl_interop=>exec( name = `move_right` ).
  ENDMETHOD.

  METHOD shoot.
    zcl_interop=>exec( name = `shoot` ).
  ENDMETHOD.

  METHOD is_alien_above.
    result = xsdbool( zcl_interop=>exec( name = `is_alien_above` ) = `true` ).
  ENDMETHOD.
ENDCLASS.
