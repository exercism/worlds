# Exercism Worlds

This repo provides you with **a playground** (not real editor!) to test your language against Exercism's new worlds and projects.
Currently, you can test both the maze and space invaders from Jiki in any Exercism language.

The student's code calls functions, such as `move` and `turn_left`, and you can watch the run play out.

There are different levels of support that a language can provide.
If you'd like to see the full potential of what a language can achieve, check JavaScript, which runs in the page and needs nothing installed.

## Setting it up

You need three things installed:

- [Go](https://go.dev/dl/) 1.26 or later, for the engine that runs your code.
- [Node.js](https://nodejs.org/) 22 or later, for the page and the build.
- Either the language runtime you want to test, or [Docker](https://docs.docker.com/get-docker/).
  Twelve languages only run via Docker, and they are listed under "Languages that only run via Docker" below.

Then follow these steps.
They use `LANG` as the example.
Use your own language's name wherever you see `LANG`, such as `python` or `common-lisp`.

### 1. Clone this repo and your test runner side by side

Currently, the test runner repos are hosted in iHiD's namespace while we iterate, to avoid spamming you with notifications on Exercism.

```
git clone https://github.com/exercism/worlds.git
git clone -b all-features https://github.com/iHiD/LANG-test-runner.git
```

You should end up with two folders next to each other:

```
worlds/
LANG-test-runner/
```

The `all-features` branch gives you the test runner with every feature it has so far, including the scripts that run a program: `bin/run-program.sh`, and `bin/build-program.sh` if your language has a build step.

### 2. Start the page

```
cd worlds
npm install
npm start
```

Run `npm install` the first time, and again after a `git pull` that changes `package.json`.
The first start takes about a minute, because Go builds the engine.
Leave `npm start` running.

### 3. Open the page

Go to http://localhost:4400 in your browser.

### 4. Run a project

1. Choose a project.
2. Choose your language.
3. Choose **Run locally** if you'd like to use your own toolchain, or **Run via Docker** if you'd like to use your test runner's Docker image.
   If the "Run locally" option is disabled, then that's not yet supported.
4. Press **Load the example solution**.
5. Press **Run code**.

You should see the run play back as an animation, and each scenario marked as passed.

Now change the code and run it again.

#### Run locally or run via Docker

The page can run your code in two ways.

The page starts on **Run locally**, and remembers your choice.

**Run locally** uses the language installed on your machine.
It runs your test runner's `bin/build-program.sh` and `bin/run-program.sh` straight from the folder you cloned.
If the page can't find that folder or its scripts, it tells you where it looked and what to do.
It is fast, and a change to those scripts takes effect the next time you press **Run code**.
Some languages need an extra step first, listed below.

**Run via Docker** runs the same two scripts inside your test runner's Docker image.
This is how Exercism runs them in production, so use it to check your test runner before you merge a change.
It needs Docker running, and an image built from your test runner.
Run this in the `worlds` folder:

```
docker build -t worlds/LANG-test-runner ../LANG-test-runner
```

Build the image again after each change to your test runner.

JavaScript needs neither, because it runs in the page.

#### Languages that only run via Docker

These languages' scripts depend on files that only exist in their Docker image, so the page turns **Run locally** off for them:
Common Lisp, Elm, Go, Groovy, Julia, Kotlin, LFE, MIPS, Pharo Smalltalk, Sather, Scala and Unison.

## Curious about what's happening?

Each language has a `languages/LANG` folder with some files you can explore. The key file is the interop file, which acts as a layer between your language and a common standard.

If you want to dive in deeper, [How Exercism Worlds works](docs/how-it-works.md) covers running from the terminal, how a run works, what a test runner adds, and how to add a language, a project or a world.

Please note that everything is very subject to change at this stage.

---

## Languages that need an extra step to run locally

Most languages run locally with nothing more than the steps above.
The languages below need something extra.
Find yours and follow its steps.
If your language isn't listed here, or in the Docker-only list above, you don't need this section.

Run each command in your test runner's folder unless the step says otherwise.

### ABAP

```
npm ci
npm run build
node dist/src/prepare_deps.js
```

### ARM64 assembly

Runs locally on Linux only.
Install `aarch64-linux-gnu-gcc` and `qemu-aarch64`.
On a Mac, use **Run via Docker**.

### AWK

On a Mac, install GNU AWK, because macOS comes with a different `awk`:

```
brew install gawk
```

### Batch

Install Wine, so that the `wine` and `wineserver` commands are available.
Running locally has not been tried yet.
If it fails, use **Run via Docker**.

### C++

Runs locally on Linux only.
On a Mac the run times out, so use **Run via Docker**.

### CoffeeScript

```
npm install
```

### D

Install `dmd`.
`dmd` has no build for Apple Silicon, so on an Apple Silicon Mac use **Run via Docker**.

### F#

Install the .NET SDK.
The Docker image uses version 10, and version 11 also works.
Running locally has not been tried on a machine with an empty NuGet cache.
If the build can't find its packages, use **Run via Docker**.

### Fortran

Runs locally on Linux only, because the code that talks to the page needs the Linux header `link.h`.
On a Mac, use **Run via Docker**.

### Gleam

```
cd packages
gleam deps download
gleam build
```

### Idris

Install Idris 2 with `pack`, with the `contrib` package.
Then set `PACK_STATE_DIR` to the folder where `pack` keeps its state, in the terminal where you start the page.

### J

Install J 9.7 at `/opt/j9.7`.
The script looks for it there.

### Lean

Runs locally on Linux only.
Install the toolchain named in the runner's `lean-toolchain` file with `elan`, and set `ELAN_HOME` to the folder `elan` installed into (usually `~/.elan`).
On a Mac, use **Run via Docker**.

### Nim

Install the Tiny C Compiler, so that the `tcc` command is available.

### Objective-C

Runs locally on Linux only, with GNUstep's `libobjc2` and `gnustep-base` installed in `/usr/local`.
On a Mac, use **Run via Docker**.

### Phix

Runs locally on Linux and Windows only.
Install Phix, so that the `p` command is available.
On a Mac, use **Run via Docker**.

### PureScript

```
cd pre-compiled
npm install
npx spago install
```

### Pyret

```
npm install -g pyret-npm@0.1.26
```

Running locally has not been tried yet.
If it fails, use **Run via Docker**.

### ReasonML

Runs locally on Linux only.

```
npm install
```

On a Mac, use **Run via Docker**.

### Red

Runs locally on Linux only.
Install Red 0.6.6 at `/usr/local/bin/red`.
On a Mac, use **Run via Docker**.

### ReScript

```
npm install
```

### RISC-V

Runs locally on Linux only.
Install Zig and `qemu-riscv32`.
On a Mac, use **Run via Docker**.

### Ruby

```
gem install mandate
```

### Rust

The script looks for Rust in `/usr/local/rustup`, so a Rust installed with `rustup` in your home folder won't be found.
Install Rust another way, for example with Homebrew:

```
brew install rust
```

### Vim script

Install Vim 9.1.0984 or later.
To have syntax errors found before the program runs, clone vim-vimlparser beside your test runner, and point `VIMLPARSER_DIR` at it in the terminal where you start the page:

```
git clone https://github.com/vim-jp/vim-vimlparser.git ../vim-vimlparser
export VIMLPARSER_DIR="$PWD/../vim-vimlparser"
```

### WebAssembly

```
pnpm install
```

### x86-64 assembly

Runs locally on x86-64 Linux only.
Install `nasm` and `gcc`.
On a Mac, use **Run via Docker**.

### YAMLScript

Install `ys` version 0.1.96.
Then, in the terminal where you start the page, run these two lines from your test runner's folder:

```
export YS_VERSION=0.1.96
export PATH="$PWD/bin:$PATH"
```

### Zig

Runs locally on x86-64 Linux only.
Install Zig 0.17.0.
On a Mac, use **Run via Docker**.

## More

[How Exercism Worlds works](docs/how-it-works.md) covers running from the terminal, how a run works, what a test runner adds, and how to add a language, a project or a world.
