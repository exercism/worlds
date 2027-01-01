// Reads the projects and languages in a checkout of the repo, and what each
// world's script says about itself.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FunctionSpec } from "../core/world";
import { engineScript, loadEngineScript, worldSlugs } from "./bundle";

export interface ScenarioInfo {
  slug: string;
  name: string;
  description: string;
  initial: unknown;
}

// What a world's script says about itself, from its describe().
export interface WorldInfo {
  slug: string;
  title: string;
  blurb: string;
  functions: FunctionSpec[];
  scenarios: ScenarioInfo[];
}

export interface TaskInfo {
  slug: string;
  name: string;
  bonus?: boolean;
  scenarios: string[];
}

export interface ProjectInfo {
  slug: string;
  world: string;
  title: string;
  blurb: string;
  functions: string[];
  stub: string[];
  tasks: TaskInfo[];
  // How long one executed line takes in the player, in milliseconds, when a project sets it.
  tick?: number;
  instructions: string;
}

export interface TemplateFile {
  template: string;
  file: string;
}

// What the playground's editor needs to know about a language.
export interface EditorSettings {
  // Keywords are separated by spaces.
  keywords: string;
  // Starts a comment that runs to the end of the line.
  comment: string;
  // What the Tab key types. It is two spaces when a language leaves it out.
  indent?: string;
}

export interface LanguageConfig {
  slug: string;
  title: string;
  main: string;
  // "engine" (the default), or "browser" for a language that the website runs in the page.
  host?: string;
  test_runner?: boolean;
  docker_only?: boolean;
  library: TemplateFile;
  starter: string;
  extra?: TemplateFile[];
  editor: EditorSettings;
}

export interface Catalog {
  root: string;
  worlds: WorldInfo[];
  projects: ProjectInfo[];
  languages: LanguageConfig[];
}

interface Describer {
  describe(): string;
}

// Read the catalog. scripts holds each world's engine script, which says what the world has.
export function loadCatalog(root: string, scripts: Record<string, string>): Catalog {
  const worlds = new Map<string, WorldInfo>();
  const world = (slug: string): WorldInfo => {
    if (!worlds.has(slug)) {
      if (!(slug in scripts)) throw new Error(`the ${slug} world has no script`);
      worlds.set(slug, JSON.parse(loadEngineScript<Describer>(scripts[slug]).describe()) as WorldInfo);
    }
    return worlds.get(slug)!;
  };

  const projects: ProjectInfo[] = [];
  for (const slug of folders(join(root, "projects"))) {
    const config = readJSON<Omit<ProjectInfo, "slug" | "instructions">>(join(root, "projects", slug, "config.json"));
    const instructions = readFileSync(join(root, "projects", slug, "instructions.md"), "utf8");
    world(config.world);
    projects.push({ slug, ...config, stub: config.stub ?? [], instructions });
  }
  // List projects by world, and within a world by how much they ask for.
  projects.sort((a, b) => (a.world !== b.world ? (a.world < b.world ? -1 : 1) : a.functions.length - b.functions.length));

  // Every folder in languages/ is a language, so adding one changes no list.
  const languages = folders(join(root, "languages")).map((slug) => ({ slug, ...readJSON<Omit<LanguageConfig, "slug">>(join(root, "languages", slug, "config.json")) }));

  const ordered = [...new Set(projects.map((project) => project.world))].map(world);
  return { root, worlds: ordered, projects, languages };
}

// Bundle each world's engine script afresh, and read the catalog with them.
export async function bundleCatalog(root: string): Promise<{ catalog: Catalog; scripts: Record<string, string> }> {
  const scripts: Record<string, string> = {};
  for (const world of worldSlugs(root)) scripts[world] = await engineScript(root, world);
  return { catalog: loadCatalog(root, scripts), scripts };
}

export function runsInBrowser(language: LanguageConfig): boolean {
  return language.host === "browser";
}

// Whether the language's test runner scripts work outside its image.
export function runsLocally(language: LanguageConfig): boolean {
  return Boolean(language.test_runner) && !language.docker_only;
}

export function example(catalog: Catalog, project: ProjectInfo, language: LanguageConfig): string {
  const file = join(catalog.root, "projects", project.slug, ".meta", "examples", language.slug, language.main);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function folders(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function readJSON<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`);
  }
}
