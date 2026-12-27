-- A recursive query makes its next row from its last one, and this one never runs out.
-- Each row is one step that keeps the wall on the character's left.
-- coalesce() works out its arguments in order until one isn't NULL,
-- so it runs two actions in a row.
WITH RECURSIVE steps(step) AS (
    SELECT NULL
    UNION ALL
    SELECT
        CASE
            WHEN can_turn_left() THEN coalesce(turn_left(), move())
            WHEN can_move() THEN move()
            WHEN can_turn_right() THEN coalesce(turn_right(), move())
            ELSE coalesce(turn_left(), turn_left())
        END
    FROM steps
)
SELECT count(*) FROM steps;
