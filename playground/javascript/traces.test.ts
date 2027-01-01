// The page rewrites a student's JavaScript so that it reports its lines. This
// runs each program in testdata/traces.txt through that rewriting, in a
// context of its own, and compares the record with the one written under the program.
//
// A trace has one run of a line to a line: the line's number, then what
// happened during that run, in order.
//
// After a change that should alter a trace, run `UPDATE=1 npm test` and read the diff.

import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { testScript } from "../../build/bundle";

const root = join(import.meta.dirname, "..", "..");
const tracesFile = join(import.meta.dirname, "testdata", "traces.txt");

// Returns a function that runs a program and gives its trace. seconds is how
// far the clock moves with each line, and a run is stopped after ten seconds.
async function tracer(): Promise<(code: string, seconds: number) => string> {
  const context: { Testing?: { trace(code: string, seconds: number): string } } = {};
  runInNewContext(await testScript(root, "playground/javascript/testing.ts", "Testing"), context);
  return (code, seconds) => context.Testing!.trace(code, seconds);
}

test("each program records its trace", async () => {
  const trace = await tracer();
  const content = readFileSync(tracesFile, "utf8");
  let rewritten = "";
  for (const section of content.replace(/^=== /, "").split("\n=== ")) {
    const [name, ...rest] = section.split("\n");
    const [code, want = ""] = rest.join("\n").split(/\n---\n(.*)/s);
    const seconds = Number(name.match(/\((\d+) seconds a line\)/)?.[1] ?? 0);
    const got = trace(code, seconds).trim();
    if (!process.env.UPDATE) assert.equal(got, want.trim(), name);
    rewritten += `=== ${name}\n${code}\n---\n${got}\n`;
  }
  if (process.env.UPDATE) writeFileSync(tracesFile, rewritten);
});

test("a run stops reporting lines after ten thousand, and carries on", async () => {
  const trace = await tracer();
  const lines = trace("for (let i = 0; i < 20000; i++) {}\nconsole.log('after');", 0).split("\n");
  assert.equal(lines.length, 10000);
  assert.match(lines[9999], /lines_stopped, print after$/);
});
