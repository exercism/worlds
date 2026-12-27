-- A recursive query makes its next row from its last one, and this one never runs out.
-- Each row shoots if an alien is above, and moves on if not.
WITH RECURSIVE turns(turn) AS (
    SELECT NULL
    UNION ALL
    SELECT CASE WHEN is_alien_above() THEN shoot() ELSE move_right() END
    FROM turns
)
SELECT count(*) FROM turns;
