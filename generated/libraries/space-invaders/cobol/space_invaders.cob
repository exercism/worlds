      *> Each of the world's functions is a program.
      *> CALL one by its name, such as CALL "MOVE-LEFT".
      *> A number or a yes or no comes back through RETURNING, into an
      *> item such as 01 WS-ANSWER PIC 9. Yes is 1 and no is 0.
      *> A number or a yes or no goes in as a BINARY-LONG item, or as
      *> a literal BY CONTENT. A string goes in as a PIC X item.
      *> A string comes back in the last item after USING.

      *> Moves the laser cannon one position to the left.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. MOVE-LEFT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"move_left" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM MOVE-LEFT.

      *> Moves the laser cannon one position to the right.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. MOVE-RIGHT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"move_right" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM MOVE-RIGHT.

      *> Fires the laser upwards.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. SHOOT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"shoot" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM SHOOT.

      *> Says whether an alien is above the laser cannon.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. IS-ALIEN-ABOVE.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"is_alien_above" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           IF REPLY = "true"
               MOVE 1 TO RETURN-CODE
           ELSE
               MOVE 0 TO RETURN-CODE
           END-IF
           GOBACK.
       END PROGRAM IS-ALIEN-ABOVE.

