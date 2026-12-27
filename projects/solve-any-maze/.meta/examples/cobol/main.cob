       IDENTIFICATION DIVISION.
       PROGRAM-ID. MAIN.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-FREE PIC 9.
       PROCEDURE DIVISION.
           PERFORM FOREVER
               PERFORM CHOOSE-DIRECTION
               CALL "MOVE"
           END-PERFORM
           STOP RUN.

       CHOOSE-DIRECTION.
           CALL "CAN-TURN-LEFT" RETURNING WS-FREE
           IF WS-FREE = 1
               CALL "TURN-LEFT"
               EXIT PARAGRAPH
           END-IF
           CALL "CAN-MOVE" RETURNING WS-FREE
           IF WS-FREE = 1
      *>       Keep going straight.
               EXIT PARAGRAPH
           END-IF
           CALL "CAN-TURN-RIGHT" RETURNING WS-FREE
           IF WS-FREE = 1
               CALL "TURN-RIGHT"
               EXIT PARAGRAPH
           END-IF
           CALL "TURN-LEFT"
           CALL "TURN-LEFT".
