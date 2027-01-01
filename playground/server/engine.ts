// Runs a student's code through the Go engine, with the world and the
// library built afresh for each run, so that an edit to either shows up on the next run.

import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import type { RunResult } from "../../core/result";
import type { Catalog, LanguageConfig, ProjectInfo } from "../../build/catalog";
import { library } from "../../build/generate";

const run = promisify(execFile);

// The engine's own name for the file that marks a folder as a solution to a project.
export const FOLDER_FILE = ".exercism-project.json";

export class Engine {
  // This process's folders: the engine's binary, the files the engine reads, and a work folder for each run.
  private readonly root = realpathSync(mkdtempSync(join(tmpdir(), "exercism-worlds-playground-")));
  private readonly binary = join(this.root, "engine");
  private readonly files = join(this.root, "files");

  constructor(
    private readonly repo: string,
    private readonly runners: string
  ) {
    mkdirSync(this.files);
    for (const name of ["languages", "projects"]) symlinkSync(join(repo, name), join(this.files, name));
  }

  async build(): Promise<void> {
    await run("go", ["build", "-o", this.binary, "./cmd/engine"], { cwd: this.repo }).catch((error: NodeJS.ErrnoException & { stderr?: string }) => {
      if (error.code === "ENOENT") throw new Error("the page needs Go to build the engine. Install Go 1.26 or later from https://go.dev/dl/, then start the page again");
      throw new Error(`the engine didn't build:\n${error.stderr ?? error.message}`);
    });
  }

  remove(): void {
    rmSync(this.root, { recursive: true, force: true });
  }

  // A folder for a language's builds of a world, so compilers can reuse their work.
  //
  // A local run has a folder for each project. What it builds stays in the
  // folder, and a build tool that compares times to the second would take the
  // last project's build for this one's.
  workDir(project: ProjectInfo, language: LanguageConfig, local: boolean): string {
    const dir = local ? join(this.root, "work", "local", project.slug, language.slug) : join(this.root, "work", "docker", project.world, language.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, FOLDER_FILE), JSON.stringify({ project: project.slug, language: language.slug }));
    return dir;
  }

  // Runs the solution in dir, which holds the engine's folder file. Its error is what the engine said went wrong.
  async test(catalog: Catalog, scripts: Record<string, string>, project: ProjectInfo, language: LanguageConfig, dir: string, local: boolean): Promise<RunResult> {
    this.write(catalog, scripts, project, language);
    const args = ["test", "-json", "-files", this.files];
    if (local) args.push("-local");
    if (local && this.runners) args.push("-runners", this.runners);
    args.push(dir);

    // The engine exits with 1 when the code doesn't pass, and then it has printed the result.
    const { stdout, stderr } = await run(this.binary, args, { cwd: this.repo, maxBuffer: 64 * 1024 * 1024 }).catch((error) => error as { stdout?: string; stderr?: string });
    try {
      return JSON.parse(stdout ?? "") as RunResult;
    } catch {
      throw new Error((stderr ?? "").trim().replace(/^engine: /, "") || "The engine stopped without a result.");
    }
  }

  // Writes what the engine reads for this run: every world's script, and the language's library for the project's world.
  private write(catalog: Catalog, scripts: Record<string, string>, project: ProjectInfo, language: LanguageConfig): void {
    for (const [world, script] of Object.entries(scripts)) this.writeFile(join("dist", "worlds", `${world}.js`), script);
    const dir = join("generated", "libraries", project.world, language.slug);
    rmSync(join(this.files, dir), { recursive: true, force: true });
    const world = catalog.worlds.find((candidate) => candidate.slug === project.world)!;
    for (const [name, content] of Object.entries(library(catalog, world, language))) this.writeFile(join(dir, name), content);
  }

  private writeFile(name: string, content: string): void {
    mkdirSync(dirname(join(this.files, name)), { recursive: true });
    writeFileSync(join(this.files, name), content);
  }
}
