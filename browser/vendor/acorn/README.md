# Acorn

This folder holds a copy of [Acorn](https://github.com/acornjs/acorn) 8.19.2, a JavaScript parser.
The files are `dist/acorn.mjs` and `dist/acorn.d.mts` from the `acorn` package on npm, unchanged, with its licence.

The playground uses it to rewrite a student's JavaScript so that the code reports each line as it runs.
The repo has no `package.json`, so the parser is kept here and the playground runs with Go alone.
