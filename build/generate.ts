// Writes each world's library in each language, and each project's starter
// file in each language, from the language's templates.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FunctionSpec } from "../core/world";
import { type Catalog, type LanguageConfig, type ProjectInfo, runsInBrowser, type WorldInfo } from "./catalog";
import { GoString, render } from "./template";

// A snake_case name from a world's functions, with the ways a template can write it.
export class Name extends GoString {
  Camel(): string {
    const parts = this.toString().split("_");
    return parts.map((part, index) => (index === 0 ? part : capitalise(part))).join("");
  }

  Pascal(): string {
    return capitalise(this.Camel());
  }

  Kebab(): string {
    return this.toString().replaceAll("_", "-");
  }

  // For languages that write names as COBOL does, such as TURN-LEFT.
  UpperKebab(): string {
    return this.Kebab().toUpperCase();
  }

  // For languages that write a class's name in capitals, such as SPACE_INVADERS in Sather.
  UpperSnake(): string {
    return this.toString().toUpperCase();
  }

  // For languages that write a package's name as one lowercase word, such as spaceinvaders in Go.
  Flat(): string {
    return this.toString().replaceAll("_", "");
  }

  // Drop a leading "is_", for languages that mark a boolean function another way.
  Predicate(): Name {
    return new Name(this.toString().replace(/^is_/, ""));
  }
}

function capitalise(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

interface TemplateFunction {
  Name: Name;
  Args: { Name: Name; Type: string }[];
  Returns: string;
  Description: string;
}

interface TemplateData {
  World: Name;
  Functions: TemplateFunction[];
  // The calls a project puts in the starter file.
  Stub: TemplateFunction[];
  HasNumberReturn(): boolean;
}

function templateFunction(spec: FunctionSpec): TemplateFunction {
  return {
    Name: new Name(spec.name),
    Args: spec.args.map((arg) => ({ Name: new Name(arg.name), Type: arg.type })),
    Returns: spec.returns ?? "",
    Description: spec.description
  };
}

function dataFor(world: WorldInfo, stub: string[] = []): TemplateData {
  const functions = world.functions.map(templateFunction);
  return {
    World: new Name(world.slug.replaceAll("-", "_")),
    Functions: functions,
    Stub: stub.flatMap((name) => functions.filter((candidate) => candidate.Name.toString() === name)),
    HasNumberReturn: () => functions.some((candidate) => candidate.Returns === "number")
  };
}

function renderFile(catalog: Catalog, language: LanguageConfig, template: string, data: TemplateData): string {
  const name = join("languages", language.slug, template);
  return render(name, readFileSync(join(catalog.root, name), "utf8"), data);
}

// Every file a student's folder gets apart from their own: the interop layer,
// the functions generated from the world, and any other files the language needs.
export function library(catalog: Catalog, world: WorldInfo, language: LanguageConfig): Record<string, string> {
  const files: Record<string, string> = {};
  const dir = join(catalog.root, "languages", language.slug, "files");
  if (existsSync(dir)) {
    for (const entry of readdirSync(dir).sort()) files[entry] = readFileSync(join(dir, entry), "utf8");
  }
  const data = dataFor(world);
  for (const file of [language.library, ...(language.extra ?? [])]) {
    files[render(file.file, file.file, data)] = renderFile(catalog, language, file.template, data);
  }
  return files;
}

// The name of the file that holds the world's functions, such as maze.rb.
export function libraryFile(world: WorldInfo, language: LanguageConfig): string {
  return render(language.library.file, language.library.file, dataFor(world));
}

// The file a student starts from: the language's opening lines, then the project's stub, which is a list of calls.
export function starter(catalog: Catalog, project: ProjectInfo, language: LanguageConfig): string {
  const world = catalog.worlds.find((candidate) => candidate.slug === project.world)!;
  return renderFile(catalog, language, language.starter, dataFor(world, project.stub));
}

// What generated/catalog.json holds, for the website: each world with its
// scenarios, each project, and each language with its library's file in each world.
export function catalogFile(catalog: Catalog) {
  return {
    worlds: catalog.worlds,
    projects: catalog.projects,
    languages: catalog.languages.map((language) => ({
      slug: language.slug,
      title: language.title,
      main: language.main,
      host: runsInBrowser(language) ? "browser" : "engine",
      editor: language.editor,
      library_files: Object.fromEntries(catalog.worlds.map((world) => [world.slug, libraryFile(world, language)]))
    }))
  };
}
