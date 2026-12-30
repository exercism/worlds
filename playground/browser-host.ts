// Does the engine's job in the page, for a language that runs in the browser.
// Each scenario runs in its own web worker, which holds the student's code and
// the world's rules, so a call is an ordinary function call.

import type { Features, RunResult, ScenarioResult, TaskConfig } from "../core/result";
import { startSession, summarise } from "../core/session";
import type { World } from "../core/world";

const TIMEOUT_SECONDS = 10;
// How long the page waits past the timeout for the worker to stop the run itself.
const GRACE_SECONDS = 3;

// What the page can do when it runs JavaScript, in the test runners' terms.
const FEATURES: Features = { tests: [], programs: ["stdout", "stdout_per_line", "structured_errors", "executed_lines"] };

export interface BrowserRun {
  world: World;
  project: string;
  language: string;
  functions: string[];
  tasks: TaskConfig[];
  code: string;
  // Where the page serves the worker's script, which `go run ./cmd/build` writes to dist/browser/worker.js.
  workerUrl?: string;
}

export async function runInBrowser(run: BrowserRun): Promise<RunResult> {
  const scenarios: ScenarioResult[] = [];
  for (const task of run.tasks) {
    for (const slug of task.scenarios) {
      scenarios.push(await runScenario(run, slug));
    }
  }
  const info = { world: run.world.slug, project: run.project, language: run.language, features: FEATURES, tasks: run.tasks };
  return summarise(info, scenarios);
}

function runScenario(run: BrowserRun, scenario: string): Promise<ScenarioResult> {
  return new Promise((resolve) => {
    const worker = new Worker(run.workerUrl ?? "/worker.js");
    const finish = (result: ScenarioResult) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    // The worker stops a run that takes too long, and keeps what happened up to
    // then. It can only do that between lines, so the page stops whatever is left.
    const timer = setTimeout(() => {
      const session = startSession(run.world, scenario, run.functions);
      finish(session.finish({ exitCode: 1, timedOut: true, timeoutSeconds: TIMEOUT_SECONDS }));
    }, (TIMEOUT_SECONDS + GRACE_SECONDS) * 1000);

    worker.onmessage = (event: MessageEvent<ScenarioResult>) => finish(event.data);
    worker.postMessage({ world: run.world.slug, scenario, functions: run.functions, code: run.code, timeoutSeconds: TIMEOUT_SECONDS });
  });
}
