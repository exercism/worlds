// The playground stands in for two parts of the website: the player in the
// editor page (timeline, scrubber, highlighted line, error tooltips), and the
// browser host that runs JavaScript in the page.

import { NO_FEATURES, type RunError, type RunResult, type ScenarioResult, type TaskConfig } from "../core/result";
import { startSession } from "../core/session";
import { worlds } from "../worlds";
import { animators } from "./animators";
import { runInBrowser } from "./browser-host";
import { Editor, type EditorLanguage } from "./editor";
import { renderMarkdown } from "./markdown";
import { type Moment, outputAt, variablesAt } from "../core/timeline";
import { Player } from "./player";

interface ProjectInfo {
  slug: string;
  world: string;
  title: string;
  functions: string[];
  tasks: TaskConfig[];
  // How long one executed line takes in the player, in milliseconds, when the project sets it.
  tick?: number;
  instructions: string;
}

interface LanguageInfo {
  slug: string;
  title: string;
  main: string;
  host: string;
  editor: EditorLanguage;
}

interface Catalog {
  projects: ProjectInfo[];
  languages: LanguageInfo[];
  // Set when the playground was started on a folder that holds a student's solution.
  folder: { path: string; project: string; language: string; code: string } | null;
}

interface Files {
  starter: string;
  example: string;
  library: { file: string; content: string };
}

// A scenario as the page shows it: before a run it has only its starting state.
interface Shown {
  slug: string;
  name: string;
  description: string;
  initial: unknown;
  result?: ScenarioResult;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const PLAY_ICON = `<svg viewBox="0 0 16 16"><path d="M5 3.5v9l7-4.5z" /></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 16 16"><path d="M5 3.5v9M11 3.5v9" /></svg>`;
const REPLAY_ICON = `<svg viewBox="0 0 16 16"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 3v2.5h2.5" style="fill:none" /></svg>`;

const ERROR_HEADINGS: Record<string, string> = {
  world: "Something didn't go as expected!",
  syntax: "We couldn't understand your code.",
  compile: "We couldn't build your code.",
  runtime: "We hit a problem running your code.",
  timeout: "Your code took too long."
};

let catalog: Catalog;
let project: ProjectInfo;
let language: LanguageInfo;
let files: Files;
let result: RunResult | null = null;
let shown: Shown[] = [];
let current = 0;
let file: "main" | "library" = "main";
let player: Player | null = null;
let running = false;
let tooltipClosed = false;

const editor = new Editor($("editor"), (code) => {
  if (file === "main" && !catalog.folder) localStorage.setItem(codeKey(), code);
  // The lines no longer match the last run, so its error would point at the wrong place.
  tooltipClosed = true;
  editor.hideTooltip();
});
editor.onTooltipClosed = () => (tooltipClosed = true);

function codeKey(): string {
  return `exercism-worlds:code:${project.slug}/${language.slug}`;
}

async function getJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error((await response.text()) || response.statusText);
  return response.json();
}

function escapeHtml(text: unknown): string {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function start(): Promise<void> {
  catalog = await getJSON<Catalog>("/api/catalog");

  const groups = new Map<string, ProjectInfo[]>();
  for (const candidate of catalog.projects) {
    groups.set(candidate.world, [...(groups.get(candidate.world) ?? []), candidate]);
  }
  $("project-select").innerHTML = [...groups]
    .map(([world, projects]) => {
      const title = worlds[world].title;
      const options = projects.map((candidate) => `<option value="${candidate.slug}">${title}: ${candidate.title}</option>`);
      return `<optgroup label="${title}">${options.join("")}</optgroup>`;
    })
    .join("");
  $("language-select").innerHTML = catalog.languages
    .filter((candidate) => !catalog.folder || candidate.slug === catalog.folder.language)
    .map((candidate) => `<option value="${candidate.slug}">${candidate.title}</option>`)
    .join("");

  const saved = catalog.folder ?? JSON.parse(localStorage.getItem("exercism-worlds:selection") || "{}");
  const projectSelect = $<HTMLSelectElement>("project-select");
  const languageSelect = $<HTMLSelectElement>("language-select");
  if (saved.project && projectSelect.querySelector(`option[value="${saved.project}"]`)) projectSelect.value = saved.project;
  if (saved.language && languageSelect.querySelector(`option[value="${saved.language}"]`)) languageSelect.value = saved.language;

  if (catalog.folder) {
    $("folder-note").hidden = false;
    $("folder-note").textContent = `Running ${catalog.folder.path}`;
    projectSelect.disabled = true;
    languageSelect.disabled = true;
    for (const id of ["example-button", "reset-button"]) $(id).hidden = true;
  }

  projectSelect.addEventListener("change", loadProject);
  languageSelect.addEventListener("change", loadProject);
  $("run-button").addEventListener("click", run);
  $("example-button").addEventListener("click", () => replaceCode(files.example));
  $("reset-button").addEventListener("click", () => replaceCode(files.starter));
  $("play-button").addEventListener("click", () => player?.toggle());
  $("back-button").addEventListener("click", () => player?.stepBy(-1));
  $("forward-button").addEventListener("click", () => player?.stepBy(1));
  $<HTMLInputElement>("scrubber").addEventListener("input", (event) => {
    const position = Number((event.target as HTMLInputElement).value) / 1000;
    player?.pause();
    player?.seek(position * player.duration);
  });
  $<HTMLSelectElement>("speed-select").addEventListener("change", (event) => {
    if (player) player.speed = Number((event.target as HTMLSelectElement).value);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      run();
    }
  });

  await loadProject();
  if (catalog.folder) run();
}

async function loadProject(): Promise<void> {
  project = catalog.projects.find((candidate) => candidate.slug === $<HTMLSelectElement>("project-select").value)!;
  language = catalog.languages.find((candidate) => candidate.slug === $<HTMLSelectElement>("language-select").value)!;
  if (!catalog.folder) {
    localStorage.setItem("exercism-worlds:selection", JSON.stringify({ project: project.slug, language: language.slug }));
  }

  const query = new URLSearchParams({ project: project.slug, language: language.slug });
  files = await getJSON<Files>(`/api/project?${query}`);
  $<HTMLLinkElement>("animator-styles").href = `/worlds/${project.world}/animator.css`;
  $("host-note").textContent = language.host === "browser" ? "Runs in this page" : "Runs on this machine";

  result = null;
  file = "main";
  $("instructions").innerHTML = renderMarkdown(project.instructions);
  renderFileTabs();
  showFile();
  showScenarios(0, false);
}

// The project's scenarios in the order of its tasks, with their results once there is a run.
function listScenarios(): Shown[] {
  const world = worlds[project.world];
  return project.tasks.flatMap((task) =>
    task.scenarios.map((slug) => {
      const scenario = world.scenarios.find((candidate) => candidate.slug === slug)!;
      const ran = result?.scenarios.find((candidate) => candidate.slug === slug);
      const initial = ran ? ran.initial : startSession(world, slug, []).initial;
      return { slug, name: scenario.name, description: scenario.description, initial, result: ran };
    })
  );
}

function renderFileTabs(): void {
  $("file-tabs").innerHTML = `
    <button class="tab" data-file="main">${language.main}</button>
    <button class="tab" data-file="library">${files.library.file}<span class="tag">read only</span></button>`;
  for (const tab of Array.from($("file-tabs").children) as HTMLElement[]) {
    tab.classList.toggle("active", tab.dataset.file === file);
    tab.addEventListener("click", () => {
      file = tab.dataset.file as "main" | "library";
      renderFileTabs();
      showFile();
    });
  }
}

function mainCode(): string {
  if (catalog.folder) return catalog.folder.code;
  return localStorage.getItem(codeKey()) ?? files.starter;
}

function showFile(): void {
  if (file === "main") {
    editor.set(mainCode(), language.editor, Boolean(catalog.folder));
    updateFromPlayer();
  } else {
    editor.set(files.library.content, language.editor, true);
  }
}

function replaceCode(code: string): void {
  localStorage.setItem(codeKey(), code);
  file = "main";
  renderFileTabs();
  showFile();
}

function renderScenarios(): void {
  let index = 0;
  $("scenarios").innerHTML = project.tasks
    .map((task) => {
      const status = result?.tasks.find((candidate) => candidate.slug === task.slug)?.status ?? "";
      const chips = task.scenarios.map(() => {
        const scenario = shown[index];
        const state = scenario.result?.status ?? "";
        const mark = state === "pass" ? "✓" : state ? "✕" : "";
        const active = index === current ? "active" : "";
        return `<button class="scenario ${state} ${active}" data-index="${index++}"><span class="dot">${mark}</span>${scenario.name}</button>`;
      });
      const bonus = task.bonus ? `<span class="bonus">Bonus</span>` : "";
      const done = status === "pass" ? `<span class="task-done">Done</span>` : "";
      return `<div class="task ${status}"><div class="task-name">${escapeHtml(task.name)}${bonus}${done}</div><div class="chips">${chips.join("")}</div></div>`;
    })
    .join("");
  for (const button of Array.from($("scenarios").querySelectorAll<HTMLElement>(".scenario"))) {
    button.addEventListener("click", () => showScenario(Number(button.dataset.index), true));
  }
}

function showScenarios(index: number, autoplay: boolean): void {
  shown = listScenarios();
  showScenario(index, autoplay);
}

function showScenario(index: number, autoplay: boolean): void {
  current = index;
  tooltipClosed = false;
  renderScenarios();
  player?.destroy();
  const scenario = shown[index];
  const events = scenario.result?.events ?? [];
  player = new Player($("stage"), animators[project.world], scenario.initial, events, project.tick, updateFromPlayer);
  player.speed = Number($<HTMLSelectElement>("speed-select").value);
  if (autoplay) player.play();
}

function updateFromPlayer(): void {
  if (!player || shown.length === 0) return;
  const scenario = shown[current].result;
  const hasRun = player.duration > 0;
  const scrubber = $<HTMLInputElement>("scrubber");

  scrubber.disabled = !hasRun;
  scrubber.value = String(hasRun ? Math.round((player.time / player.duration) * 1000) : 0);
  $("play-button").innerHTML = player.playing ? PAUSE_ICON : player.finished && hasRun ? REPLAY_ICON : PLAY_ICON;

  const stop = player.stop;
  const atEnd = !hasRun || player.finished;
  const onError = Boolean(scenario?.error || scenario?.line) && player.time >= errorTime(scenario!);

  if (file === "main") {
    if (result?.line) editor.showLine(result.line, true);
    else if (onError && scenario?.line) editor.showLine(scenario.line, true);
    else if (stop && !atEnd) editor.showLine(stop.line);
    else editor.showLine(0);

    if (!onError && hasRun) tooltipClosed = false;
    if (onError && scenario?.error?.start_line && !tooltipClosed && !running) showErrorTooltip(scenario.error);
    else editor.hideTooltip();
  }
  renderStatus(stop, atEnd || onError);
  renderInspector(stop);
}

// When the run reaches the scenario's error. An error has its place in the
// record, so it gets its time like everything else. A syntax or compile error
// has nothing before it, so it shows straight away.
function errorTime(scenario: ScenarioResult): number {
  const moments = player!.timeline.moments;
  for (let index = moments.length - 1; index >= 0; index--) {
    const { event, time, end } = moments[index];
    if (event.type === "error") return time;
    if (event.type === "call" && event.error) return end;
  }
  return scenario.error ? 0 : player!.duration;
}

// An error has a line when a world's rules gave it, or when whatever ran the
// code reports errors as data (the structured_errors feature).
function showErrorTooltip(error: RunError): void {
  if (!error.start_line) return;
  const where = error.type ? `<code>${escapeHtml(error.type)}</code> ` : "";
  const message = escapeHtml(error.message).replace(/`([^`]+)`/g, "<code>$1</code>");
  const heading = ERROR_HEADINGS[error.kind] || ERROR_HEADINGS.runtime;
  editor.showTooltip(error.start_line, "Oops, something went wrong!", `<h2>${heading}</h2><p>${where}${message}</p>`);
}

function where(line: number | undefined): string {
  return line ? `Line ${line}: ` : "";
}

// The calls to the world made at a stop: the stop itself when it is a call, or
// the calls that follow a line before the next line starts.
function callsAt(stop: Moment): string {
  const moments = player!.timeline.moments;
  const calls: string[] = [];
  for (let index = stop.index; index < moments.length; index++) {
    const { event } = moments[index];
    if (index > stop.index && (stop.event.type === "call" || event.type === "line" || event.type === "error")) break;
    if (event.type !== "call") continue;
    const reply = event.result ? ` returned <code>${escapeHtml(event.result)}</code>` : "";
    calls.push(`<code>${escapeHtml(event.name)}</code>${reply}`);
  }
  return calls.join(", ");
}

function renderStatus(stop: Moment | null, showVerdict: boolean): void {
  const status = $("status");
  const scenario = shown[current];
  const ran = scenario.result;
  if (running) {
    status.className = "status";
    status.textContent = "Running your code…";
  } else if (result && result.scenarios.length === 0) {
    status.className = "status error";
    status.innerHTML = `<span class="badge">Error</span><span>${where(result.line)}${escapeHtml(result.message)}</span>`;
  } else if (ran && showVerdict) {
    const label = { pass: "Passed", fail: "Failed", error: "Error" }[ran.status];
    status.className = `status ${ran.status}`;
    status.innerHTML = `<span class="badge">${label}</span><span>${where(ran.line)}${escapeHtml(ran.message)}</span>`;
  } else if (stop) {
    status.className = "status";
    status.innerHTML = `<span class="badge">Line ${stop.line}</span><span>${callsAt(stop)}</span>`;
  } else {
    status.className = "status";
    status.textContent = ran ? "Press play to watch the run." : scenario.description;
  }
}

// Under the editor: what the code has printed by now, and, for a language
// whose test runner reports each line, the variables at this point in the run.
function renderInspector(stop: Moment | null): void {
  const ran = shown[current]?.result;
  const traced = Boolean(result?.features.programs.includes("executed_lines"));
  $("variables-panel").hidden = !traced;

  if (traced && player) {
    const { values, changed } = variablesAt(player.timeline, player.finished ? lastStop() : stop);
    const names = Object.keys(values);
    $("variables").innerHTML = names.length
      ? names.map((name) => `<div class="variable ${changed.includes(name) ? "changed" : ""}"><code>${escapeHtml(name)}</code><code>${escapeHtml(values[name])}</code></div>`).join("")
      : `<p class="empty">No variables yet.</p>`;
  }

  const blocks: string[] = [];
  const printed = player ? outputAt(player.timeline, player.time, player.finished) : "";
  if (printed) blocks.push(`<pre>${escapeHtml(printed.trimEnd())}</pre>`);
  if (result?.output) blocks.push(`<h3>Build output</h3><pre class="errors">${escapeHtml(result.output)}</pre>`);
  const atEnd = !player || player.duration === 0 || player.finished;
  // The raw error output is for a language whose errors don't come as data.
  if (ran?.stderr && atEnd && !ran.error) blocks.push(`<h3>Error output</h3><pre class="errors">${escapeHtml(ran.stderr.trimEnd())}</pre>`);

  const empty = result ? "Your code hasn't printed anything." : "Run your code to see what it prints.";
  const output = $("output");
  output.innerHTML = blocks.length ? blocks.join("") : `<p class="empty">${empty}</p>`;
  output.scrollTop = output.scrollHeight;
}

function lastStop(): Moment | null {
  const stops = player!.timeline.stops;
  return stops[stops.length - 1] ?? null;
}

async function runCode(): Promise<RunResult> {
  if (catalog.folder) {
    const ran = await getJSON<{ code: string; result: RunResult }>("/api/run-folder", { method: "POST" });
    catalog.folder.code = ran.code;
    return ran.result;
  }
  if (language.host === "browser") {
    const world = worlds[project.world];
    return runInBrowser({ world, project: project.slug, language: language.slug, functions: project.functions, tasks: project.tasks, code: editor.value });
  }
  return getJSON<RunResult>("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project: project.slug, language: language.slug, code: editor.value })
  });
}

async function run(): Promise<void> {
  if (running) return;
  running = true;
  file = "main";
  renderFileTabs();
  showFile();
  const button = $<HTMLButtonElement>("run-button");
  button.classList.add("running");
  button.disabled = true;
  button.querySelector(".label")!.textContent = "Running";
  player?.pause();
  updateFromPlayer();

  let outcome: RunResult;
  try {
    outcome = await runCode();
  } catch (error) {
    const output = String((error as Error).message || error);
    outcome = { world: project.world, project: project.slug, language: language.slug, features: NO_FEATURES, status: "error", message: "The run couldn't start.", output, tasks: [], scenarios: [] };
  }
  running = false;
  button.classList.remove("running");
  button.disabled = false;
  button.querySelector(".label")!.textContent = "Run code";
  showResult(outcome);
}

function showResult(outcome: RunResult): void {
  result = outcome;
  if (catalog.folder) showFile();
  const firstProblem = outcome.scenarios.findIndex((scenario) => scenario.status !== "pass");
  showScenarios(Math.max(firstProblem, 0), true);
}

start();
