// Runs the student's JavaScript against one scenario, inside a web worker.
// The world's functions are globals. Each one asks the world's rules directly.

import { startSession, type Session } from "../core/session";
import { worlds } from "../worlds";

declare function importScripts(url: string): void;

interface Request {
  world: string;
  scenario: string;
  functions: string[];
  code: string;
}

// Thrown to stop the student's code when the run is over.
class RunOver {
  constructor(readonly failed: boolean) {}
}

const camel = (name: string) => name.replace(/_(.)/g, (_, letter: string) => letter.toUpperCase());

let session: Session;
let codeUrl = "";

function lineIn(stack: string | undefined): number {
  const index = stack ? stack.indexOf(codeUrl) : -1;
  if (index === -1) return 0;
  const match = stack!.slice(index + codeUrl.length).match(/^:(\d+)/);
  return match ? Number(match[1]) : 0;
}

function finish(exitCode: number, stderr = ""): void {
  postMessage(session.finish({ exitCode, stderr }));
}

self.onmessage = (event: MessageEvent<Request>) => {
  const request = event.data;
  const world = worlds[request.world];
  session = startSession(world, request.scenario, request.functions);

  const globals = self as unknown as Record<string, unknown>;
  for (const spec of world.functions) {
    if (request.functions.indexOf(spec.name) === -1) continue;
    globals[camel(spec.name)] = (...args: unknown[]) => {
      const reply = session.call(spec.name, lineIn(new Error().stack), args.map(String));
      if (reply.status !== "ok") throw new RunOver(reply.status === "error");
      if (spec.returns === "boolean") return reply.value === "true";
      if (spec.returns === "number") return Number(reply.value);
      return spec.returns === "string" ? reply.value : undefined;
    };
  }
  console.log = (...values: unknown[]) => {
    session.record("stdout", lineIn(new Error().stack) || null, { text: values.map(String).join(" ") + "\n" });
  };

  codeUrl = URL.createObjectURL(new Blob([request.code], { type: "text/javascript" }));
  // Nothing here catches an error from the student's code. The handler below
  // gets it with the line it came from, which a catch would lose for a syntax error.
  importScripts(codeUrl);
  finish(0);
};

self.addEventListener("error", (event: ErrorEvent) => {
  event.preventDefault();
  const thrown = event.error;
  if (thrown instanceof RunOver) return finish(thrown.failed ? 1 : 0);

  const syntax = thrown instanceof SyntaxError && lineIn(thrown.stack) === 0;
  const line = lineIn(thrown?.stack) || (event.filename === codeUrl ? event.lineno : 0);
  const message = String(thrown?.message ?? event.message).replace(/^Failed to execute 'importScripts' on 'WorkerGlobalScope': /, "");
  const type = thrown?.name ?? "Error";
  session.record("error", null, {
    kind: syntax ? "syntax" : "runtime",
    message,
    type,
    file: "main.js",
    start_line: line || null,
    start_column: syntax && event.colno ? event.colno : undefined
  });
  finish(1, `${type}: ${message}`);
});
