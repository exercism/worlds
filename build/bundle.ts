// Turns the repo's TypeScript into JavaScript with esbuild.

import { readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import * as esbuild from "esbuild";

// List the worlds in a checkout of the repo.
export function worldSlugs(root: string): string[] {
  return readdirSync(join(root, "worlds"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, "worlds", entry.name, "index.ts")))
    .map((entry) => entry.name)
    .sort();
}

// Bundle one world's rules and scenarios, with the shared session code, into a
// script that defines Bundle.engine. The engine's JavaScript is older than a
// browser's, so newer syntax is compiled down.
export function engineScript(root: string, world: string): Promise<string> {
  const entry = `import { bind } from "./core/engine";\nimport { world } from "./worlds/${world}";\nexport const engine = bind(world);\n`;
  return build({
    stdin: { contents: entry, resolveDir: root, loader: "ts", sourcefile: `engine-${world}.ts` },
    format: "iife",
    globalName: "Bundle",
    target: "es2017"
  });
}

// Bundle a page's script, with everything it imports, as a module. A module
// served while it is being written has its source map inside it.
export function browserModule(root: string, entry: string, sourcemap = true): Promise<string> {
  return build({ entryPoints: [join(root, entry)], format: "esm", target: "es2022", sourcemap: sourcemap ? "inline" : false });
}

// Bundle a web worker's script. It is a plain script and not a module, so that
// it can load the student's code with importScripts.
export function workerScript(root: string, entry: string): Promise<string> {
  return build({ entryPoints: [join(root, entry)], format: "iife", target: "es2022" });
}

// Bundle a file as a script that defines a global with the file's exports, so
// that the tests can run browser code without a browser.
export function testScript(root: string, entry: string, global: string): Promise<string> {
  return build({ entryPoints: [join(root, entry)], format: "iife", globalName: global, target: "es2017" });
}

// Run a world's engine script, as the engine does, and return its Bundle.engine.
export function loadEngineScript<T>(script: string): T {
  const context: { Bundle?: { engine: T } } = {};
  runInNewContext(script, context);
  if (!context.Bundle) throw new Error("the world's script doesn't define Bundle");
  return context.Bundle.engine;
}

async function build(options: esbuild.BuildOptions): Promise<string> {
  try {
    const result = await esbuild.build({
      bundle: true,
      write: false,
      logLevel: "silent",
      charset: "utf8",
      outfile: join(tmpdir(), "bundle.js"),
      ...options
    });
    return result.outputFiles![0].text;
  } catch (error) {
    const errors = (error as esbuild.BuildFailure).errors;
    if (!errors) throw error;
    const messages = await esbuild.formatMessages(errors, { kind: "error" });
    throw new Error(messages.join("\n").trim());
  }
}
