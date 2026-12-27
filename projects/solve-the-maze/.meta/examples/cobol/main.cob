       IDENTIFICATION DIVISION.
       PROGRAM-ID. MAIN.
       PROCEDURE DIVISION.
           PERFORM 2 TIMES
               CALL "MOVE"
           END-PERFORM
           CALL "TURN-LEFT"
           PERFORM 2 TIMES
               CALL "MOVE"
           END-PERFORM
           CALL "TURN-LEFT"
           PERFORM 2 TIMES
               CALL "MOVE"
           END-PERFORM
           CALL "TURN-RIGHT"
           PERFORM 2 TIMES
               CALL "MOVE"
           END-PERFORM
           CALL "TURN-RIGHT"
           PERFORM 6 TIMES
               CALL "MOVE"
           END-PERFORM
           CALL "TURN-LEFT"
           PERFORM 2 TIMES
               CALL "MOVE"
           END-PERFORM
           STOP RUN.
