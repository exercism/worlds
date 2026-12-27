CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
  PRIVATE SECTION.
    METHODS walk
      IMPORTING steps TYPE i.
ENDCLASS.

CLASS zcl_main IMPLEMENTATION.
  METHOD if_oo_adt_classrun~main.
    walk( 2 ).
    zcl_maze=>turn_left( ).
    walk( 2 ).
    zcl_maze=>turn_left( ).
    walk( 2 ).
    zcl_maze=>turn_right( ).
    walk( 2 ).
    zcl_maze=>turn_right( ).
    walk( 6 ).
    zcl_maze=>turn_left( ).
    walk( 2 ).
  ENDMETHOD.

  METHOD walk.
    DO steps TIMES.
      zcl_maze=>move( ).
    ENDDO.
  ENDMETHOD.
ENDCLASS.
