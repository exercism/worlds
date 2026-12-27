# SQLite

SQLite runs inside its test runner's image, `worlds/sqlite-test-runner`, which has the `sqlite3` shell, version 3.54.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/sqlite-test-runner.
`bin/build-program.sh` writes the file to run to `.build/main.sql`, in about 0.01 seconds.
`bin/run-program.sh` runs that file with `sqlite3 -bail` for each scenario, in about 0.13 seconds for a maze with 65 calls.
Each call takes about 2 milliseconds, because each one starts a process.

## What a program looks like

A program is `main.sql`, a list of SQL statements that the `sqlite3` shell runs in order.
A world's functions keep their own names, such as `turn_left()`, and a program calls one wherever SQL takes an expression.
A function that does something gives `NULL`.
A function that says yes or no gives 1 or 0.

```sql
SELECT move();
SELECT move() FROM generate_series(1, 3);
SELECT turn_left();
```

A query works out `move()` once for each row it reads, so the second statement moves three times.

SQL has no loop and no `if` statement, and that costs the student more here than in any language with statements.

- A choice is a `CASE` expression.
  SQLite works out the `WHEN` conditions in order and only the branch it takes.
- A loop is a recursive query, which makes its next row from its last one.
  With `UNION ALL` and no `WHERE`, it never runs out of rows, so it runs until the world stops the program.
- Two actions in one row go in `coalesce()`, as in `coalesce(turn_left(), move())`.
  `coalesce()` works out its arguments in order until one isn't `NULL`, and an action gives `NULL`.
- A value that has to last between steps is a column of the recursive query, or a row in a table.

```sql
WITH RECURSIVE turns(turn) AS (
    SELECT NULL
    UNION ALL
    SELECT CASE WHEN is_alien_above() THEN shoot() ELSE move_right() END
    FROM turns
)
SELECT count(*) FROM turns;
```

The student has to know when SQLite works out an expression.
SQLite works out the parts of `CASE` and of `coalesce()` in order, and stops as soon as it has its answer.
Its documentation gives no order for the columns of one row, or for the two sides of `AND` and `OR`.
The example solutions use only `CASE` and `coalesce()`.

The shell prints every row of every `SELECT`.
So `SELECT move();` prints an empty line, and a program that moves 20 times this way prints 20 empty lines.

## How a call reaches the engine

SQL can't open a file, and it has no statement that defines a function.
The `sqlite3` shell has one function that runs a command, `edit(text, command)`.
It writes the text to a file, runs the command with the file's name, and gives back what the file then holds.

So the build runs `files/preprocess.awk` over `main.sql`.
It writes each call to one of the world's functions as an `edit()` that runs `files/interop.sh`.
`move()` on line 7 becomes `nullif(edit(concat_ws(char(9),'move',7),'sh interop.sh'),'')`.
Every line keeps its number, and each call carries the line it is written on.

`interop.sh` sends the call to the engine and writes the reply's value to the file.
Its function is `exec_interop`.
It opens each pipe for each call, which relies on the engine holding both pipes open for the whole run.
It doesn't send `program_started`, which the engine doesn't need.

The world's library, such as `maze.sql`, holds only comments.
`preprocess.awk` reads each function's name, arguments and return type from its `-- function` lines.
It finds the library by reading every `.sql` file in the folder except `main.sql`.

The rewrite has these costs:

- A syntax error shows the rewritten statement, with `edit(...)` where the student wrote `move()`.
  The line number is the student's.
- A world's function exists only as text that the build replaces.
  A student who runs `sqlite3 < main.sql` by hand gets "no such function: move".
- `preprocess.awk` reads the code as text.
  It leaves strings, quoted names and comments alone, and replaces a function's name wherever a `(` follows it.
- If an argument is `NULL`, the call is sent without it.
  No function of either world takes an argument today.

## Stopping

SQL has no statement that ends the shell.
To stop the program, `interop.sh` writes the exit code to `.build/exit-code` and fails, which makes `edit()` fail.
The shell runs with `-bail`, so it stops at the first statement that fails.
`bin/run-program.sh` then exits with the code in the file, and leaves the message of that failure ("EDITOR returned non-zero") out of the error output.
SQL has nothing that catches an error, so a program can't carry on after the stop.

## Errors

SQLite prints an error as `Parse error near line 5:` or `Error near line 5:`, and `error_line` in `config.json` reads both.
The number is the line that the statement starts on, so an error inside a long statement is marked on its first line.
SQLite reads one statement at a time, so the statements before a syntax error have already run when it is found.
The build can't check the program first, because a statement can depend on a table made by the one before it.

## Another way to do it

A loadable extension written in C would make each function a real SQL function, and would end the program itself.
The image has no C compiler.
Alpine's `tcc`, `tcc-libs-static`, `musl-dev` and `sqlite-dev` packages add about 15 MB to it, and `tcc` built a working extension in about 0.01 seconds on arm64 and on x86-64.
That needs a change to the test runner's Dockerfile, so it was left out.
The rewrite would stay, because a C function can't learn the line it was called from either.

## Features

The runner's `features-list` branch, https://github.com/iHiD/sqlite-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
