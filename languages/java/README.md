# Java

Java runs inside its test runner's image, `worlds/java-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `java Main.java`, which compiles the program in memory and runs it, in about 0.4 seconds for each scenario.
