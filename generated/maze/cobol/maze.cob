      *> Each of the world's functions is a program.
      *> CALL one by its name, such as CALL "MOVE".
      *> A number or a yes or no comes back through RETURNING, into an
      *> item such as 01 WS-ANSWER PIC 9. Yes is 1 and no is 0.
      *> A number or a yes or no goes in as a BINARY-LONG item, or as
      *> a literal BY CONTENT. A string goes in as a PIC X item.
      *> A string comes back in the last item after USING.

      *> Moves the character one cell forward.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. MOVE.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"move" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM MOVE.

      *> Turns the character 90 degrees to its left.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. TURN-LEFT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"turn_left" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM TURN-LEFT.

      *> Turns the character 90 degrees to its right.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. TURN-RIGHT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"turn_right" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           GOBACK.
       END PROGRAM TURN-RIGHT.

      *> Says whether the cell ahead of the character is free.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. CAN-MOVE.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"can_move" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           IF REPLY = "true"
               MOVE 1 TO RETURN-CODE
           ELSE
               MOVE 0 TO RETURN-CODE
           END-IF
           GOBACK.
       END PROGRAM CAN-MOVE.

      *> Says whether the cell to the character's left is free.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. CAN-TURN-LEFT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"can_turn_left" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           IF REPLY = "true"
               MOVE 1 TO RETURN-CODE
           ELSE
               MOVE 0 TO RETURN-CODE
           END-IF
           GOBACK.
       END PROGRAM CAN-TURN-LEFT.

      *> Says whether the cell to the character's right is free.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. CAN-TURN-RIGHT.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 REPLY PIC X(4096).
       PROCEDURE DIVISION.
           CALL "EXEC-INTEROP" USING Z"can_turn_right" X"00" REPLY
               BY VALUE LENGTH OF REPLY
           IF REPLY = "true"
               MOVE 1 TO RETURN-CODE
           ELSE
               MOVE 0 TO RETURN-CODE
           END-IF
           GOBACK.
       END PROGRAM CAN-TURN-RIGHT.

