# Emacs Lisp

Emacs Lisp runs inside its test runner's image, `worlds/emacs-lisp-test-runner`, which has Emacs 31.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/emacs-lisp-test-runner.
`bin/build-program.sh` byte-compiles each `.el` file in the folder once, in about 0.2 seconds, and leaves a `.elc` file next to it.
`bin/run-program.sh` loads `main.elc` in a new Emacs for each scenario, in about 0.2 seconds, half of which is Emacs starting.
The image is x86-64 only, and those times are from an ARM Mac that emulates it.
The compiler's warnings come back at the start of each scenario's error output, each as `main.el:7:2: Warning:` and the message.

A program is `main.el`.
It starts with a `lexical-binding` line and a `require` of the world, such as `(require 'maze)`.
Without the `lexical-binding` line the program still runs, and every scenario carries the compiler's warning about it.
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `-p` and loses a leading `is-`, so `is_alien_above` is `(alien-above-p)`.
Emacs Lisp has no packages, so a world's functions have no prefix, and the interop layer's own names start with `interop-`.
The interop function is `interop-exec`.
A world function with the name of one of Emacs's own functions would replace it, and no function in the two worlds has such a name.

A function in Emacs Lisp can't see the line of the code that called it.
The byte compiler reads each symbol with its position in the file.
So each of a world's functions has a compiler macro, and while `main.el` compiles, the macro turns `(move)` into a call that carries its line.
The functions are still ordinary functions, so `#'move` can be passed as a value.
A call the compiler can't see, such as `(funcall step)` or `(mapc #'funcall (list #'move))`, reports line 0.
`(funcall #'move)` reports its own line.
A program that is loaded from `main.el` without being compiled reports line 0 for every call.

If a program defines its own `move`, Emacs uses the program's definition from that line on and gives no error.

The first call starts `cat` on the replies pipe and sends `program_started`, because Emacs can't read a named pipe one line at a time.
Emacs stops `cat` when the program ends.
Each call opens the calls pipe, writes one line and closes it.

`interop-exec` stops the program with `kill-emacs`, with `kill-emacs-hook` emptied first.
Nothing in the student's code can catch that: no `condition-case`, no `unwind-protect` and no function the program added to `kill-emacs-hook`.

A file that doesn't compile stops the build.
The compiler reports an error on the line where its top-level form starts, as `main.el:6:2: Error:`, so an error inside a long `defun` is marked on the `defun` line.
A stray `)` is reported as `Invalid read syntax: ")", 6, 7`, and `error_line` in `config.json` reads the line from that.
A missing `)` is reported as `End of file during parsing` with no line, so the engine marks none.
A call to a function that is never defined is a warning in Emacs Lisp, so the build passes, and the program stops with an error when it reaches the call.
The engine still marks the line, because the warning names it.
Any other error at run time is printed as its type and message, followed by Emacs's backtrace of compiled code, with no line.
If the build printed warnings, the engine marks the line of the first warning for such an error, which may be another line.

A program can use what comes with Emacs, such as `cl-lib` and `seq`.
It can't install packages, because the container has no network.

`princ` writes to the output, and `message` writes to the error output.

The playground's editor reads a `'` as the start of a string, so a quoted form such as `'(1 2 3)` is coloured as one up to the next `'` on its line.
It splits a name at each hyphen, so it colours the `if` in `cl-remove-if` and leaves `turn-left` plain.

## Features

The runner's `features-list` branch, https://github.com/iHiD/emacs-lisp-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
