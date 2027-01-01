// Runs JavaScript as the worker does and writes what the record holds, one
// run of a line to a line. The Go test in this folder runs it, so that the rewriting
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
  const maze: Record<string, unknown> = {};
  for (const name of Object.keys(FUNCTIONS)) {
    maze[name] = () => {
      const reply = session.call(FUNCTIONS[name], 0, []);
      if (reply.status !== "ok") throw new RunOver(reply.status === "error" ? 1 : 0);
      return reply.value === "true";
    };
  }
  globals.maze = maze;
  let seconds = 0;
  const tracer = new Tracer(session, 10, () => (seconds += secondsPerLine) * 1000);
  globals[HOOK] = tracer;
  // The worker reads a print's line and an error's line from the stack. Nothing here has a stack to read, so the tracer says which line is running.
  globals.console = { log: (value: unknown) => session.stdoutWritten(tracer.line, typeof value === "string" ? value : inspect(value)) };

  const instrumented = instrument(code);
  if ("problem" in instrumented) return `syntax ${instrumented.problem.line}:${instrumented.problem.column} ${instrumented.problem.message}`;
  let over = new RunOver(0);
  try {
    (0, eval)(instrumented.code);
  } catch (thrown) {
    if (thrown instanceof RunOver) over = thrown;
    else session.errorRaised({ kind: "runtime", message: String((thrown as Error).message), start_line: tracer.line });
  }

  const result = session.finish({ exitCode: over.exitCode, timedOut: over.timedOut });
  return result.lines_executed
    .map((entry) => {
      const events = entry.events.map((event) => {
        switch (event.type) {
          case "variable_changed":
            return `${event.name}=${event.value}`;
          case "call":
            return `call ${event.name}${event.result === undefined ? "" : ` returned ${event.result}`}`;
          case "stdout":
            return `print ${event.text}`;
          case "error":
            return `error ${event.error.kind}`;
          default:
            return event.type;
        }
      });
      return `${entry.line ?? "-"}: ${events.join(", ")}`.trim();
    })
    .join("\n");
}
