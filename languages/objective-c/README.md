# Objective-C

Objective-C runs inside its test runner's image, `worlds/objective-c-test-runner`.
The runner's scripts are on the `all-features` branch of https://github.com/iHiD/objective-c-test-runner.
`bin/build-program.sh` builds every `.m` file in the folder once with `clang`, with ARC and blocks turned on, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.
The build takes about 0.3 seconds in the image and a scenario takes about 0.015 seconds.
The compiler's warnings come back at the start of each scenario's error output.

## The test runner is a template

Exercism's Objective-C test runner is still the template that every new test runner starts from.
Its `bin/run.sh` runs `RUN_TESTS_COMMAND` in place of the tests, its Dockerfile installs no compiler, and the track's `config.json` has `"test_runner": false`.
The track's exercises are tested with XCTest in Xcode on a Mac, and no Linux setup for them exists.
So the fork's Dockerfile builds an image that can't run the two scripts.
The image used here is built from a local Dockerfile, in "Building the image" below.
It has `clang`, the GNUstep Objective-C runtime (libobjc2) and GNUstep's Foundation (gnustep-base).
The fork's branch leaves the Dockerfile and `bin/run.sh` unchanged.

## Writing a program

A program is `main.m`, with an ordinary `main` function.
It imports the world's header, such as `#import "Maze.h"`, which imports Foundation.
A world's functions are called as C functions with camel-case names: `move()`, `turnLeft()`, `canMove()`.
A function that says yes or no returns a `BOOL`.

Objective-C has no way to find the caller's line at run time.
So each of a world's functions is a macro in the world's header, and the macro passes `__LINE__` to `[Interop exec:line:arguments:]`.
A program can call `move()`, and can't take the address of `move` or pass it as a block.
`^{ move(); }` works, and the call is reported on the line the block was written on.
A program that defines its own function named `move` will not compile, and the error names the line of that function.

Programs are built with ARC, so they don't call `retain` or `release`.
Object literals, subscripts, blocks, fast enumeration and `@try` all work.

Foundation here is GNUstep's and differs from Apple's in places:

- `NSURLSession`, XML parsing and TLS are left out of the build.
- Text conversion covers only the encodings GNUstep has built in, such as UTF-8, UTF-16, ASCII and Latin-1, because the build has no iconv.
- `NSLog` writes to stderr with a date and a process number in front, as it does on a Mac.
- A program that writes through `[NSFileHandle fileHandleWithStandardOutput]`, or asks a caught exception for its `description`, ends with a segmentation fault after `main` returns, even with no Worlds code in it.

## Running and stopping

The interop layer sends `program_started` from a C constructor, before `main` runs.
It stops the program with `_exit`, after flushing its output.
Nothing in the student's code can stop that: no `@catch` or `@finally` block and no `atexit` handler runs.

A compile error has the form `main.m:5:23: error:`, and the engine marks that line.
An uncaught exception prints its name and reason, such as `Uncaught exception NSRangeException, reason: Index 3 is out of range 1`.
With `programs.structured_errors`, the runner sends it with the line in `main.m` that threw and the frames above it, and does the same for a crash such as a write through a null pointer.
Without it, neither has a line, and if the build printed a warning, the engine marks the warning's line, which can be the wrong line.

## Building the image

Build the image with this Dockerfile, using a checkout of the fork's `all-features` branch as the build's folder:

```
FROM alpine:3.22 AS gnustep
RUN apk add --no-cache build-base clang lld cmake samurai git bash tar libffi-dev icu-dev curl-dev
ENV CC=clang CXX=clang++ LDFLAGS=-fuse-ld=lld
RUN git clone --depth 1 --branch v2.2.1 https://github.com/gnustep/libobjc2.git /src/libobjc2 \
 && sed -i 's/_URC_END_OF_STACK == err && //' /src/libobjc2/eh_personality.c \
 && cmake -S /src/libobjc2 -B /src/libobjc2/build -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=/usr/local -DTESTS=OFF \
 && cmake --build /src/libobjc2/build -j2 \
 && cmake --install /src/libobjc2/build --strip
RUN git clone --depth 1 --branch make-2_9_3 https://github.com/gnustep/tools-make.git /src/make \
 && cd /src/make \
 && ./configure --prefix=/usr/local --with-layout=fhs --with-library-combo=ng-gnu-gnu --with-runtime-abi=gnustep-2.2 \
 && make install
RUN git clone --depth 1 --branch base-1_31_1 https://github.com/gnustep/libs-base.git /src/base \
 && cd /src/base \
 && sed -i 's/^#ifdef __va_copy$/#if 1/; s/__va_copy (ap_save, ap)/__builtin_va_copy (ap_save, ap)/' Source/GSFormat.m \
 && . /usr/local/share/GNUstep/Makefiles/GNUstep.sh \
 && ./configure --disable-tls --disable-xml --disable-xslt --disable-zeroconf --disable-iconv --disable-nsurlsession \
 && make -j2 debug=no \
 && make install debug=no strip=yes

FROM alpine:3.22
RUN apk add --no-cache jq coreutils clang lld musl-dev libffi icu-libs libcurl python3
COPY --from=gnustep /usr/local /usr/local
WORKDIR /opt/test-runner
COPY . .
RUN for script in bin/prepare-*.sh; do [ ! -e "${script}" ] || "${script}" || exit 1; done
ENTRYPOINT ["/opt/test-runner/bin/run.sh"]
```

```
docker build -t worlds/objective-c-test-runner -f <path to that Dockerfile> <path to the test runner's checkout>
```

The build takes about five minutes, and the image is about 530 MB, most of it `clang`.
The image builds on amd64 and on arm64.
The first `sed` line changes one condition in libobjc2.
On Alpine for arm64 the unwinder returns a meaningless value when no code catches an exception, so libobjc2 never calls GNUstep's handler and the program aborts without a message.
With the change, libobjc2 calls the handler whenever a throw returns.
The second `sed` line makes GNUstep's `GSFormat.m` copy its `va_list` with clang's `__builtin_va_copy`.
On Alpine, `__va_copy` isn't defined when that file is compiled, so without the change it assigns one `va_list` to another, which fails on amd64, where `va_list` is an array.
GNUstep needs GNU `tar` to install and needs libcurl to configure with this runtime, although `NSURLSession` is left out.
The runner's feature branches need Python 3, and each `bin/prepare-*.sh` script compiles the code those branches link into programs, once.

## Features

The runner's `features-list` branch, https://github.com/iHiD/objective-c-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
Three branches sit on it:

- `programs.structured_errors`, https://github.com/iHiD/objective-c-test-runner/pull/3, sends compile errors (with `syntax` for clang's parse errors), exceptions that nothing catches, and crashes, with their frames in `main.m`.
- `programs.executed_lines`, https://github.com/iHiD/objective-c-test-runner/pull/4, rewrites `main.m` from clang's syntax tree to send each line and each variable it changed.
- `programs.stdout_per_line`, https://github.com/iHiD/objective-c-test-runner/pull/5, sends each print to `stdout` with its line.
  `NSLog` writes to stderr, and is left as it is.
