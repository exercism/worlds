CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.

CLASS zcl_main IMPLEMENTATION.
  METHOD if_oo_adt_classrun~main.
    " Write your solution here.
    zcl_maze=>move( ).
    zcl_maze=>move( ).
    zcl_maze=>turn_left( ).
  ENDMETHOD.
ENDCLASS.
