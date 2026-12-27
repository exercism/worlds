CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.

CLASS zcl_main IMPLEMENTATION.
  METHOD if_oo_adt_classrun~main.
    DO.
      IF zcl_maze=>can_turn_left( ) = abap_true.
        zcl_maze=>turn_left( ).
      ELSEIF zcl_maze=>can_move( ) = abap_true.
        " Keep going straight.
      ELSEIF zcl_maze=>can_turn_right( ) = abap_true.
        zcl_maze=>turn_right( ).
      ELSE.
        zcl_maze=>turn_left( ).
        zcl_maze=>turn_left( ).
      ENDIF.

      zcl_maze=>move( ).
    ENDDO.
  ENDMETHOD.
ENDCLASS.
