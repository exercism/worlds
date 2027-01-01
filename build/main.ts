// Writes the files that are made from others. dist/ gets each world's script
// for the engine and the browser's worker. generated/ gets each world's library
// in each language, each project's starter file in each language, and
// catalog.json, which lists the worlds, projects and languages. With --check
// it writes nothing, and fails if either folder is out of date.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { workerScript } from "./bundle";
import { bundleCatalog } from "./catalog";
import { catalogFile, library, starter } from "./generate";

const OUTPUTS = ["dist", "generated"];

export async function built(root: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  const { catalog, scripts } = await bundleCatalog(root);
  for (const [world, script] of Object.entries(scripts)) files[`dist/worlds/${world}.js`] = script;
  files["dist/browser/worker.js"] = await workerScript(root, "playground/worker.ts");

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
    console.log(`Wrote ${Object.keys(files).length} files to ${OUTPUTS.map((dir) => `${dir}/`).join(" and ")}.`);
    return;
  }

  const stale = Object.entries(files)
    .filter(([name, content]) => !existsSync(join(root, name)) || readFileSync(join(root, name), "utf8") !== content)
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
