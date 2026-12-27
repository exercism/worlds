// The world as the engine sees it from Go. The build bundles this file with one
// world into a script, and the engine runs that script inside itself. Everything
// crosses between Go and the script as JSON text.

import type { RunEnd, ScenarioResult } from "./result";
import { type RunInfo, type Session, startSession, summarise } from "./session";
import type { World } from "./world";

// A field on the pipe can't hold a tab or a new line, so these are written as \t, \n, \r and \\.
function escape(field: string): string {
  return field.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
}

export function bind(world: World) {
  let session: Session | null = null;

  return {
    describe(): string {
      return JSON.stringify({
        slug: world.slug,
        title: world.title,
        blurb: world.blurb,
        functions: world.functions,
        scenarios: world.scenarios.map((scenario) => ({
          slug: scenario.slug,
          name: scenario.name,
          description: scenario.description,
          initial: startSession(world, scenario.slug, []).initial
        }))
      });
    },

    start(scenarioSlug: string, offered: string): void {
      session = startSession(world, scenarioSlug, JSON.parse(offered) as string[]);
    },

    // Returns the line to send back to the student's program.
    call(name: string, line: number, args: string): string {
      const reply = session!.call(name, line, JSON.parse(args) as string[]);
      return reply.status === "ok" ? `ok\t${escape(reply.value)}` : reply.status === "done" ? "done" : `error\t${reply.value}`;
    },

    // Records an event from a test runner. line is 0 when the runner sent none beside the data.
    record(type: string, line: number, data: string): void {
      session!.record(type, line || null, JSON.parse(data) as Record<string, unknown>);
    },

    finish(end: string): string {
      return JSON.stringify(session!.finish(JSON.parse(end) as RunEnd));
    },

    summarise(info: string, scenarios: string): string {
      return JSON.stringify(summarise(JSON.parse(info) as RunInfo, JSON.parse(scenarios) as ScenarioResult[]));
    }
  };
}
