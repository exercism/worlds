CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.

CLASS zcl_main IMPLEMENTATION.
  METHOD if_oo_adt_classrun~main.
    DO.
      WHILE zcl_space_invaders=>is_alien_above( ) = abap_true.
        zcl_space_invaders=>shoot( ).
      ENDWHILE.
      zcl_space_invaders=>move_right( ).
    ENDDO.
  ENDMETHOD.
ENDCLASS.
