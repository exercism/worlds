// Runs the student's JavaScript against one scenario, inside a web worker.
// The world's functions are on one global object named after the world, such
// as maze.move(). Each one asks the world's rules directly.
//
// The worker does for JavaScript what a test runner's run-program does for
// another language: it reports each line that runs, each print and any error.

import type { RunError } from "../core/result";
import { startSession, type Session } from "../core/session";
import { worlds } from "../worlds";
import { inspect } from "./javascript/inspect";
import { HOOK, instrument, type SyntaxProblem } from "./javascript/instrument";
import { RunOver, Tracer } from "./javascript/tracer";

declare function importScripts(url: string): void;

interface Request {
  world: string;
  scenario: string;
  functions: string[];
  code: string;
  timeoutSeconds: number;
}

const FILE = "main.js";
const PRINT_LIMIT = 2000;

const camel = (name: string) => name.replace(/_(.)/g, (_, letter: string) => letter.toUpperCase());

let session: Session;
let timeoutSeconds = 0;
let codeUrl = "";
let tracer: Tracer | null = null;
// Set when the code didn't parse, so it ran as the student wrote it.
let problem: SyntaxProblem | null = null;

// The places in the student's code that a stack passes through, innermost first.
function framesIn(stack: string | undefined): NonNullable<RunError["stack"]> {
  const frames: NonNullable<RunError["stack"]> = [];
  for (const row of (stack ?? "").split("\n")) {
    const index = row.indexOf(codeUrl);
    const position = index === -1 ? null : row.slice(index + codeUrl.length).match(/^:(\d+)/);
    if (!position) continue;
    // Chrome writes "at name (place)". Firefox and Safari write "name@place".
    const name = (row.match(/^\s*at (?:async )?(?:new )?([^\s(]+) \(/) ?? row.match(/^([^@]+)@/))?.[1];
    const known = name && !/^(global code|eval code|<anonymous>)$/.test(name);
    frames.push({ line: Number(position[1]), file: FILE, ...(known ? { function: name.replace(/^Object\./, "") } : {}) });
  }
  return frames;
}

function lineIn(stack: string | undefined): number {
  return framesIn(stack)[0]?.line ?? 0;
}

function finish(over: RunOver, stderr = ""): void {
  postMessage(session.finish({ exitCode: over.exitCode, stderr, timedOut: over.timedOut, timeoutSeconds }));
}

function print(...values: unknown[]): void {
  const text = values.map((value) => (typeof value === "string" ? value : inspect(value, PRINT_LIMIT))).join(" ");
  // The stack names the line that printed. The tracer's line stands in when a browser gives no stack.
  session.stdoutWritten(lineIn(new Error().stack) || (tracer?.line ?? null), text + "\n");
}

self.onmessage = (event: MessageEvent<Request>) => {
  const request = event.data;
  const world = worlds[request.world];
  session = startSession(world, request.scenario, request.functions);
  timeoutSeconds = request.timeoutSeconds;

  const library: Record<string, unknown> = {};
  for (const spec of world.functions) {
    if (request.functions.indexOf(spec.name) === -1) continue;
    library[camel(spec.name)] = (...args: unknown[]) => {
      const reply = session.call(spec.name, lineIn(new Error().stack), args.map(String));
      if (reply.status !== "ok") throw new RunOver(reply.status === "error" ? 1 : 0);
      if (spec.returns === "boolean") return reply.value === "true";
      if (spec.returns === "number") return Number(reply.value);
      return spec.returns === "string" ? reply.value : undefined;
    };
  }
  // The object and its name can't be changed, so a student's own move or maze can't take the world's place without an error.
  Object.defineProperty(self, camel(world.slug.replace(/-/g, "_")), { value: Object.freeze(library) });
  Object.assign(console, { log: print, info: print, debug: print, warn: print, error: print });

  const instrumented = instrument(request.code);
  if ("problem" in instrumented) problem = instrumented.problem;
  tracer = new Tracer(session, timeoutSeconds);
  (self as unknown as Record<string, unknown>)[HOOK] = tracer;

  const code = "code" in instrumented ? instrumented.code : request.code;
  codeUrl = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  // Nothing here catches an error from the student's code. The handler below
  // gets it with the line it came from, which a catch would lose for a syntax error.
  importScripts(codeUrl);
  finish(new RunOver(0));
};

self.addEventListener("error", (event: ErrorEvent) => {
  event.preventDefault();
  const thrown = event.error;
  if (thrown instanceof RunOver) return finish(thrown);

  const stack = framesIn(thrown?.stack);
  const syntax = thrown instanceof SyntaxError && stack.length === 0;
  const eventLine = event.filename === codeUrl ? event.lineno : 0;
  const line = stack[0]?.line || eventLine || (syntax ? (problem?.line ?? 0) : (tracer?.line ?? 0));
  // The rewritten code has the student's lines and not their columns, so a
  // column is only right when the code ran as written.
  const column = syntax && problem ? (eventLine ? event.colno : problem.column) : 0;
  const message = String(thrown?.message ?? event.message).replace(/^Failed to execute 'importScripts' on 'WorkerGlobalScope': /, "");
  const type = thrown?.name ?? "Error";
  session.errorRaised({
    kind: syntax ? "syntax" : "runtime",
    message,
    type,
    file: FILE,
    start_line: line || null,
    ...(column ? { start_column: column } : {}),
    ...(stack.length > 0 ? { stack } : {}),
    raw: `${type}: ${message}`
  });
  finish(new RunOver(1), `${type}: ${message}`);
});
