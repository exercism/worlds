-- A query runs move() once for each row it reads, so two rows are two moves.
SELECT move() FROM generate_series(1, 2);
SELECT turn_left();
SELECT move() FROM generate_series(1, 2);
SELECT turn_left();
SELECT move() FROM generate_series(1, 2);
SELECT turn_right();
SELECT move() FROM generate_series(1, 2);
SELECT turn_right();
SELECT move() FROM generate_series(1, 6);
SELECT turn_left();
SELECT move() FROM generate_series(1, 2);
