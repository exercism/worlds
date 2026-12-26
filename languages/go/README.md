# Go

Go runs inside its test runner's image, `worlds/go-test-runner`.
The runner's `bin/run-program.sh` has the `structured_errors` feature.
It builds the student's code itself, so that a compile error comes back as data.
