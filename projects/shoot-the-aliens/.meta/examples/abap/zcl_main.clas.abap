CLASS zcl_main DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
ENDCLASS.

CLASS zcl_main IMPLEMENTATION.
  METHOD if_oo_adt_classrun~main.
    DATA distances TYPE STANDARD TABLE OF i WITH EMPTY KEY.
    distances = VALUE #( ( 1 ) ( 2 ) ( 3 ) ( 3 ) ).

    LOOP AT distances INTO DATA(steps).
      DO steps TIMES.
        zcl_space_invaders=>move_right( ).
      ENDDO.
      zcl_space_invaders=>shoot( ).
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
