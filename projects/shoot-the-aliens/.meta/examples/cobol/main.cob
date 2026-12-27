       IDENTIFICATION DIVISION.
       PROGRAM-ID. MAIN.
       PROCEDURE DIVISION.
           CALL "MOVE-RIGHT"
           CALL "SHOOT"
           PERFORM 2 TIMES
               CALL "MOVE-RIGHT"
           END-PERFORM
           CALL "SHOOT"
           PERFORM 3 TIMES
               CALL "MOVE-RIGHT"
           END-PERFORM
           CALL "SHOOT"
           PERFORM 3 TIMES
               CALL "MOVE-RIGHT"
           END-PERFORM
           CALL "SHOOT"
           STOP RUN.
