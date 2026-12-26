# Go

Go runs inside its test runner's image, `worlds/go-test-runner`.
The runner's scripts are on the `structured-errors` branch of https://github.com/iHiD/go-test-runner, and they have the `structured_errors` feature.
`bin/build-program.sh` builds the student's code once with `go build`, leaves it in the folder as `program`, and sends a compile error back as data.
`bin/run-program.sh` runs that program for each scenario.
