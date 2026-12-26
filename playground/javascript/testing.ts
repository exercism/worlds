// Runs JavaScript as the worker does and writes what the record holds, one
// event to a line. The Go test in this folder runs it, so that the rewriting
// is checked without a browser.

import { startSession } from "../../core/session";
import { world } from "../../worlds/maze";
import { inspect } from "./inspect";
import { HOOK, instrument } from "./instrument";
import { RunOver, Tracer } from "./tracer";

const FUNCTIONS: Record<string, string> = { move: "move", turnLeft: "turn_left", canMove: "can_move" };

// secondsPerLine is how far the clock moves each time a line runs. The run is stopped after ten seconds.
export function trace(code: string, secondsPerLine: number): string {
  const session = startSession(world, "first-maze", Object.values(FUNCTIONS));
  const globals = globalThis as unknown as Record<string, unknown>;
  for (const name of Object.keys(FUNCTIONS)) {
    globals[name] = () => {
      const reply = session.call(FUNCTIONS[name], 0, []);
      if (reply.status !== "ok") throw new RunOver(reply.status === "error" ? 1 : 0);
      return reply.value === "true";
    };
  }
  globals.console = { log: (value: unknown) => session.record("stdout", null, { text: typeof value === "string" ? value : inspect(value) }) };
  let seconds = 0;
  globals[HOOK] = new Tracer(session, 10, () => (seconds += secondsPerLine) * 1000);

  const instrumented = instrument(code);
  if ("problem" in instrumented) return `syntax ${instrumented.problem.line}:${instrumented.problem.column} ${instrumented.problem.message}`;
  let over = new RunOver(0);
  try {
    (0, eval)(instrumented.code);
  } catch (thrown) {
    if (thrown instanceof RunOver) over = thrown;
    else session.record("error", null, { kind: "runtime", message: String((thrown as Error).message), start_line: null });
  }

  const result = session.finish({ exitCode: over.exitCode, timedOut: over.timedOut });
  return result.events
    .map((event) => {
      switch (event.type) {
        case "line": {
          const variables = Object.entries(event.variables ?? {}).map(([name, value]) => ` ${name}=${value}`);
          return `${event.line}${"+".repeat(event.depth)}${variables.join("")}`;
        }
        case "call":
          return `call ${event.name}${event.error ? " failed" : ""}`;
        case "stdout":
          return `print ${event.text}`;
        case "error":
          return `error ${event.error.kind} ${event.error.start_line ?? ""}`.trim();
        default:
          return event.type;
      }
    })
    .join("\n");
}
