// Writes the files that are made from others. dist/worlds/ gets each world's
// script for the engine. dist/browser/ gets what a page loads: the worlds and
// the browser host as a module, the worker, and each world's stylesheet and
// images. generated/ gets each world's library
// in each language, each project's starter file in each language, and
// catalog.json, which lists the worlds, projects and languages. engine/files.zip
// gets every file the engine reads, so the engine can build them into itself.
// With --check it writes nothing, and fails if any of them is out of date.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { zip } from "./archive";
import { browserModule, workerScript } from "./bundle";
import { bundleCatalog } from "./catalog";
import { catalogFile, library, starter } from "./generate";

const OUTPUTS = ["dist", "generated"];
const ENGINE_FILES = "engine/files.zip";

export async function built(root: string): Promise<Record<string, string | Buffer>> {
  const files: Record<string, string | Buffer> = {};
  const { catalog, scripts } = await bundleCatalog(root);
  for (const [world, script] of Object.entries(scripts)) files[`dist/worlds/${world}.js`] = script;
  files["dist/browser/worker.js"] = await workerScript(root, "browser/worker.ts");
  files["dist/browser/index.js"] = await browserModule(root, "browser/index.ts", false);
  for (const world of Object.keys(scripts)) {
    for (const name of readdirSync(join(root, "worlds", world), { recursive: true, encoding: "utf8" }).sort()) {
      if (name === "animator.css" || (name.startsWith(`images${sep}`) && statSync(join(root, "worlds", world, name)).isFile())) {
        files[`dist/browser/worlds/${world}/${name.split(sep).join("/")}`] = readFileSync(join(root, "worlds", world, name));
      }
    }
  }

  for (const world of catalog.worlds) {
    for (const language of catalog.languages) {
      for (const [name, content] of Object.entries(library(catalog, world, language))) {
        files[`generated/libraries/${world.slug}/${language.slug}/${name}`] = content;
      }
    }
  }
  for (const project of catalog.projects) {
    for (const language of catalog.languages) {
      files[`generated/starters/${project.slug}/${language.slug}/${language.main}`] = starter(catalog, project, language);
    }
  }
  files["generated/catalog.json"] = JSON.stringify(catalogFile(catalog), null, 2) + "\n";
  // Keep the Go files in generated/, such as Go's starter files, out of the repo's own Go module.
  files["generated/go.mod"] = "module github.com/exercism/worlds/generated\n";
  files[ENGINE_FILES] = zip(engineFiles(root, files));
  return files;
}

// Returns what the engine reads: each language's config.json, the projects, each world's script, and the generated libraries and starters.
function engineFiles(root: string, built: Record<string, string | Buffer>): Record<string, string | Buffer> {
  const files: Record<string, string | Buffer> = {};
  for (const language of readdirSync(join(root, "languages"), { withFileTypes: true })) {
    if (language.isDirectory()) files[`languages/${language.name}/config.json`] = readFileSync(join(root, "languages", language.name, "config.json"));
  }
  for (const entry of readdirSync(join(root, "projects"), { recursive: true, withFileTypes: true })) {
    const file = relative(root, join(entry.parentPath, entry.name)).split(sep).join("/");
    if (entry.isFile() && entry.name !== ".DS_Store") files[file] = readFileSync(join(root, file));
  }
  for (const [name, content] of Object.entries(built)) {
    if (/^(dist\/worlds|generated\/libraries|generated\/starters)\//.test(name)) files[name] = content;
  }
  return files;
}

async function main(): Promise<void> {
  const root = process.cwd();
  if (!existsSync(join(root, "worlds"))) throw new Error("run the build from the root of the repo");
  const files = await built(root);

  if (!process.argv.includes("--check")) {
    for (const dir of OUTPUTS) rmSync(join(root, dir), { recursive: true, force: true });
    for (const [name, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), content);
    }
    console.log(`Wrote ${Object.keys(files).length} files to ${OUTPUTS.map((dir) => `${dir}/`).join(", ")} and ${ENGINE_FILES}.`);
    return;
  }

  const stale = Object.entries(files)
    .filter(([name, content]) => !existsSync(join(root, name)) || !readFileSync(join(root, name)).equals(Buffer.from(content)))
    .map(([name]) => name);
  for (const dir of OUTPUTS) {
    if (!existsSync(join(root, dir))) continue;
    for (const name of readdirSync(join(root, dir), { recursive: true, withFileTypes: true })) {
      const file = relative(root, join(name.parentPath, name.name));
      if (name.isFile() && !(file in files) && !file.endsWith(".DS_Store")) stale.push(file);
    }
  }
  stale.sort();
  if (stale.length > 0) throw new Error(`these files are out of date: ${stale.join(", ")}. Run \`npm run build\``);
}

main().catch((error: Error) => {
  console.error("build:", error.message);
  process.exit(1);
});
