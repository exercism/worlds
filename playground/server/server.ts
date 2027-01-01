// Serves the playground from a checkout of the repo. It bundles the TypeScript
// on every request, so an edit to a world shows up on the next reload or run.

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { browserModule, workerScript } from "../../build/bundle";
import { bundleCatalog, type Catalog, example, runsInBrowser, runsLocally } from "../../build/catalog";
import { library, libraryFile, starter } from "../../build/generate";
import { Engine, FOLDER_FILE } from "./engine";

export interface Options {
  port: number;
  // A folder made by `engine new`. The page runs the solution in it.
  folder: string;
  // The folder that holds a checkout of each test runner for a local run. When it is empty, the checkouts are beside the repo.
  runners: string;
  // A page that may call the API as well as the playground's own, such as the website in development.
  origin: string;
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json"
};

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

type Handler = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

export async function serve(options: Options): Promise<void> {
  const repo = process.cwd();
  if (!existsSync(join(repo, "worlds", "index.ts"))) throw new Error("run the playground from the root of the repo");
  if (options.folder) readFolder(options.folder, (await bundleCatalog(repo)).catalog);

  console.log("Building the engine…");
  const engine = new Engine(repo, options.runners);
  process.on("exit", () => engine.remove());
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(0));
  await engine.build();

  // One run at a time, as the engine keeps one work folder for each project and language.
  let running = Promise.resolve();
  const oneAtATime = <T>(work: () => Promise<T>): Promise<T> => {
    const next = running.then(work);
    running = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  };

  const runCode: Handler = async (request, response) => {
    const body = JSON.parse(await readBody(request, 1 << 20)) as { project: string; language: string; code: string; local: boolean };
    const { catalog, scripts } = await bundleCatalog(repo);
    const { project, language } = find(catalog, body.project, body.language);
    const result = await oneAtATime(async () => {
      const dir = engine.workDir(project, language, body.local);
      writeFileSync(join(dir, language.main), body.code);
      return engine.test(catalog, scripts, project, language, dir, body.local);
    });
    sendJSON(response, result);
  };

  const runFolder: Handler = async (request, response) => {
    const body = JSON.parse(await readBody(request, 1 << 10)) as { local: boolean };
    const ran = await oneAtATime(async () => {
      const { catalog, scripts } = await bundleCatalog(repo);
      const { project, language, code } = readFolder(options.folder, catalog);
      return { code, result: await engine.test(catalog, scripts, project, language, options.folder, body.local) };
    });
    sendJSON(response, ran);
  };

  const catalogInfo: Handler = async (_request, response) => {
    const { catalog } = await bundleCatalog(repo);
    let folder = null;
    if (options.folder) {
      const solution = readFolder(options.folder, catalog);
      folder = { path: options.folder, project: solution.project.slug, language: solution.language.slug, code: solution.code };
    }
    sendJSON(response, {
      projects: catalog.projects,
      languages: catalog.languages.map((language) => ({
        slug: language.slug,
        title: language.title,
        main: language.main,
        host: runsInBrowser(language) ? "browser" : "engine",
        // Whether the page offers a run on this machine as well as one via Docker.
        local: runsLocally(language),
        editor: language.editor
      })),
      folder
    });
  };

  const projectFiles: Handler = async (request, response) => {
    const query = new URL(request.url!, "http://localhost").searchParams;
    const { catalog } = await bundleCatalog(repo);
    const { project, language } = find(catalog, query.get("project"), query.get("language"));
    const world = catalog.worlds.find((candidate) => candidate.slug === project.world)!;
    const file = libraryFile(world, language);
    sendJSON(response, {
      starter: starter(catalog, project, language),
      example: example(catalog, project, language),
      library: { file, content: library(catalog, world, language)[file] }
    });
  };

  const api: Record<string, Handler> = { "/api/catalog": catalogInfo, "/api/project": projectFiles, "/api/run": runCode, "/api/run-folder": runFolder };

  const server = createServer(async (request, response) => {
    const path = new URL(request.url!, "http://localhost").pathname;
    try {
      if (path in api) {
        if (!allowOrigin(request, response, options.origin)) return;
        await api[path](request, response);
      } else if (path === "/app.js") {
        await sendScript(response, () => browserModule(repo, "playground/app.ts"));
      } else if (path === "/worker.js") {
        await sendScript(response, () => workerScript(repo, "playground/worker.ts"));
      } else if (path.startsWith("/worlds/")) {
        sendWorldFile(response, repo, path.slice("/worlds/".length));
      } else {
        sendFile(response, join(repo, "playground"), path === "/" ? "index.html" : path.slice(1));
      }
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      response.end((error as Error).message);
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, "127.0.0.1", resolve);
  });
  console.log(`\nOpen http://localhost:${options.port} in a browser. Press Ctrl+C to stop.`);
}

function find(catalog: Catalog, projectSlug: string | null, languageSlug: string | null) {
  const project = catalog.projects.find((candidate) => candidate.slug === projectSlug);
  const language = catalog.languages.find((candidate) => candidate.slug === languageSlug);
  if (!project || !language) throw new HttpError(404, "404 page not found");
  return { project, language };
}

// Reads the solution in a folder made by `engine new`.
function readFolder(folder: string, catalog: Catalog) {
  const marker = join(folder, FOLDER_FILE);
  if (!existsSync(marker)) throw new Error(`${folder} isn't a project folder (it has no ${FOLDER_FILE}). Create one with \`engine new\``);
  const named = JSON.parse(readFileSync(marker, "utf8")) as { project: string; language: string };
  const project = catalog.projects.find((candidate) => candidate.slug === named.project);
  const language = catalog.languages.find((candidate) => candidate.slug === named.language);
  if (!project || !language) throw new Error(`${FOLDER_FILE} names a project or language that this repo doesn't have`);
  return { project, language, code: readFileSync(join(folder, language.main), "utf8") };
}

// Refuse a request from any other site's page, because a run executes code on
// this machine. Let the website in development call the API from its own page.
function allowOrigin(request: IncomingMessage, response: ServerResponse, allowed: string): boolean {
  const origin = request.headers.origin;
  if (origin && origin !== `http://${request.headers.host}` && origin !== allowed) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(`The playground only answers its own page and ${allowed}. Start it with -origin to allow another.`);
    return false;
  }
  if (origin === allowed) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.setHeader("Vary", "Origin");
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return false;
  }
  return true;
}

function readBody(request: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(400, "http: request body too large"));
        request.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function sendJSON(response: ServerResponse, value: unknown): void {
  response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(value) + "\n");
}

// A script that didn't build shows its error in the console, and on the page.
async function sendScript(response: ServerResponse, bundle: () => Promise<string>): Promise<void> {
  let code: string;
  try {
    code = await bundle();
  } catch (error) {
    const message = JSON.stringify("The TypeScript didn't build.\n\n" + (error as Error).message);
    code = `const failed = ${message};\nconsole.error(failed);\nif (typeof document !== "undefined") document.body.innerHTML = "<pre class='build-error'></pre>", document.querySelector("pre").textContent = failed;\n`;
  }
  response.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
  response.end(code);
}

// Serves a world's stylesheet and images, and nothing else under worlds/.
function sendWorldFile(response: ServerResponse, repo: string, name: string): void {
  const [world, ...rest] = name.split("/");
  const inside = rest.join("/");
  if (!world || !(inside === "animator.css" || inside.startsWith("images/"))) throw new HttpError(404, "404 page not found");
  sendFile(response, join(repo, "worlds", world), inside);
}

function sendFile(response: ServerResponse, dir: string, name: string): void {
  const file = normalize(join(dir, decodeURIComponent(name)));
  if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) throw new HttpError(404, "404 page not found");
  response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
  response.end(readFileSync(file));
}
