SELECT move_right();
SELECT shoot();
-- A query runs move_right() once for each row it reads.
SELECT move_right() FROM generate_series(1, 2);
SELECT shoot();
SELECT move_right() FROM generate_series(1, 3);
SELECT shoot();
SELECT move_right() FROM generate_series(1, 3);
SELECT shoot();
