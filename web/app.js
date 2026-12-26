import { Editor } from "/editor.js";
import { Player } from "/player.js";
import { renderMarkdown } from "/markdown.js";

const $ = (id) => document.getElementById(id);

const PLAY_ICON = `<svg viewBox="0 0 16 16"><path d="M5 3.5v9l7-4.5z" /></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 16 16"><path d="M5 3.5v9M11 3.5v9" /></svg>`;
const REPLAY_ICON = `<svg viewBox="0 0 16 16"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 3v2.5h2.5" style="fill:none" /></svg>`;

const state = {
  catalog: null,
  replay: null,
  world: null,
  project: null,
  language: null,
  info: null,
  view: null,
  result: null,
  scenario: 0,
  file: "main",
  player: null,
  running: false,
  tooltipClosed: false
};

const ERROR_HEADINGS = {
  world: "Something didn't go as expected!",
  syntax: "We couldn't understand your code.",
  runtime: "We hit a problem running your code.",
  timeout: "Your code took too long."
};

const editor = new Editor($("editor"), (code) => {
  if (state.file === "main" && !state.replay) localStorage.setItem(codeKey(), code);
  // The lines no longer match the last run, so its error would point at the wrong place.
  state.tooltipClosed = true;
  editor.hideTooltip();
});
editor.onTooltipClosed = () => (state.tooltipClosed = true);

function codeKey() {
  return `exercism-projects:code:${state.world}/${state.project}/${state.language}`;
}

async function getJSON(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error((await response.text()) || response.statusText);
  return response.json();
}

async function start() {
  state.catalog = await getJSON("/api/catalog");
  state.replay = state.catalog.replay;

  $("project-select").innerHTML = state.catalog.worlds
    .map(
      (world) =>
        `<optgroup label="${world.title}">${world.projects
          .map((project) => `<option value="${world.slug}/${project.slug}">${world.title}: ${project.title}</option>`)
          .join("")}</optgroup>`
    )
    .join("");
  $("language-select").innerHTML = state.catalog.languages
    .map((language) => `<option value="${language.slug}">${language.title}</option>`)
    .join("");

  const saved = state.replay
    ? { project: `${state.replay.world}/${state.replay.project}`, language: state.replay.language }
    : JSON.parse(localStorage.getItem("exercism-projects:selection") || "{}");
  if (saved.project && $("project-select").querySelector(`option[value="${saved.project}"]`)) $("project-select").value = saved.project;
  if (saved.language && $("language-select").querySelector(`option[value="${saved.language}"]`)) $("language-select").value = saved.language;

  if (state.replay) {
    $("replay-note").hidden = false;
    $("project-select").disabled = true;
    $("language-select").disabled = true;
    document.querySelector(".editor-actions").hidden = true;
  }

  $("project-select").addEventListener("change", loadProject);
  $("language-select").addEventListener("change", loadProject);
  $("run-button").addEventListener("click", run);
  $("example-button").addEventListener("click", () => replaceCode(state.info.example));
  $("reset-button").addEventListener("click", () => replaceCode(state.info.starter));
  $("play-button").addEventListener("click", () => state.player?.toggle());
  $("back-button").addEventListener("click", () => state.player?.stepBy(-1));
  $("forward-button").addEventListener("click", () => state.player?.stepBy(1));
  $("scrubber").addEventListener("input", (event) => {
    const position = event.target.value / 1000;
    state.player.pause();
    state.player.seek(position * state.player.duration);
  });
  $("speed-select").addEventListener("change", (event) => {
    if (state.player) state.player.speed = Number(event.target.value);
  });
  $("info-tabs").addEventListener("click", (event) => {
    if (event.target.dataset.panel) showPanel(event.target.dataset.panel);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      run();
    }
  });

  await loadProject();
  if (state.replay) showResult(state.replay.result);
}

async function loadProject() {
  [state.world, state.project] = $("project-select").value.split("/");
  state.language = $("language-select").value;
  if (!state.replay) {
    localStorage.setItem("exercism-projects:selection", JSON.stringify({ project: $("project-select").value, language: state.language }));
  }

  const query = new URLSearchParams({ world: state.world, project: state.project, language: state.language });
  state.info = await getJSON(`/api/project?${query}`);
  $("view-styles").href = `/worlds/${state.world}/view/view.css`;
  state.view = await import(`/worlds/${state.world}/view/view.js`);

  state.result = null;
  state.scenario = 0;
  state.file = "main";
  $("instructions").innerHTML = renderMarkdown(state.info.instructions);
  showPanel("instructions");
  renderFileTabs();
  showFile();
  renderScenarios();
  showScenario(0, false);
}

function renderFileTabs() {
  $("file-tabs").innerHTML = `
    <button class="tab" data-file="main">${state.info.main}</button>
    <button class="tab" data-file="library">${state.info.library.file}<span class="tag">read only</span></button>`;
  for (const tab of $("file-tabs").children) {
    tab.classList.toggle("active", tab.dataset.file === state.file);
    tab.addEventListener("click", () => {
      state.file = tab.dataset.file;
      renderFileTabs();
      showFile();
    });
  }
}

function mainCode() {
  if (state.replay) return state.replay.code;
  return localStorage.getItem(codeKey()) ?? state.info.starter;
}

function showFile() {
  if (state.file === "main") {
    editor.set(mainCode(), state.language, Boolean(state.replay));
    updateFromPlayer();
  } else {
    editor.set(state.info.library.content, state.language, true);
  }
}

function replaceCode(code) {
  localStorage.setItem(codeKey(), code);
  state.file = "main";
  renderFileTabs();
  showFile();
}

function scenarios() {
  return state.result?.scenarios?.length ? state.result.scenarios : state.info.scenarios;
}

function renderScenarios() {
  $("scenarios").innerHTML = scenarios()
    .map((scenario, index) => {
      const status = scenario.status || "";
      const mark = status === "pass" ? "✓" : status ? "✕" : "";
      return `<button class="scenario ${status} ${index === state.scenario ? "active" : ""}" data-index="${index}"><span class="dot">${mark}</span>${scenario.name}</button>`;
    })
    .join("");
  for (const button of $("scenarios").children) {
    button.addEventListener("click", () => showScenario(Number(button.dataset.index), true));
  }
}

function showScenario(index, autoplay) {
  state.scenario = index;
  state.tooltipClosed = false;
  renderScenarios();
  state.player?.destroy();
  state.player = new Player({ stage: $("stage"), view: state.view, scenario: scenarios()[index], onTime: updateFromPlayer });
  state.player.speed = Number($("speed-select").value);
  renderOutput();
  if (autoplay) state.player.play();
}

function updateFromPlayer() {
  const player = state.player;
  if (!player) return;
  const scenario = scenarios()[state.scenario];
  const hasRun = player.duration > 0;

  $("scrubber").disabled = !hasRun;
  $("scrubber").value = hasRun ? Math.round((player.time / player.duration) * 1000) : 0;
  $("play-button").innerHTML = player.playing ? PAUSE_ICON : player.finished && hasRun ? REPLAY_ICON : PLAY_ICON;

  const frame = player.frameAt(player.time);
  const atEnd = !hasRun || player.finished;
  const failedHere = Boolean(frame?.step.error) && player.time >= frame.end;

  if (state.file === "main") {
    const onError = (atEnd && scenario.line > 0) || failedHere;
    if (state.result?.line) editor.showLine(state.result.line, true);
    else if (atEnd && scenario.line) editor.showLine(scenario.line, true);
    else if (frame && !atEnd) editor.showLine(frame.step.line, failedHere);
    else editor.showLine(0);

    if (!onError && hasRun) state.tooltipClosed = false;
    if (onError && scenario.error && !state.tooltipClosed && !state.running) showErrorTooltip(scenario.error);
    else editor.hideTooltip();
  }
  renderStatus(scenario, frame, atEnd || failedHere);
}

// An error has a line when a world's rules gave it, or when the language's
// runner reports errors with their lines (the line_errors feature).
function showErrorTooltip(error) {
  const where = error.class ? `<code>${escapeHtml(error.class)}</code> ` : "";
  const message = escapeHtml(error.message).replace(/`([^`]+)`/g, "<code>$1</code>");
  editor.showTooltip(error.line, "Oops, something went wrong!", `<h2>${ERROR_HEADINGS[error.kind] || ERROR_HEADINGS.runtime}</h2><p>${where}${message}</p>`);
}

function renderStatus(scenario, frame, showVerdict) {
  const status = $("status");
  if (state.running) {
    status.className = "status";
    status.textContent = "Running your code…";
  } else if (state.result && !state.result.scenarios.length) {
    status.className = "status error";
    status.innerHTML = `<span class="badge">Error</span><span>${where(state.result.line)}${escapeHtml(state.result.message)} See the Output tab.</span>`;
  } else if (scenario.status && showVerdict) {
    const label = { pass: "Passed", fail: "Failed", error: "Error" }[scenario.status];
    const more = scenario.status === "error" && !scenario.error ? " See the Output tab." : "";
    status.className = `status ${scenario.status}`;
    status.innerHTML = `<span class="badge">${label}</span><span>${where(scenario.line)}${escapeHtml(scenario.message)}${more}</span>`;
  } else if (frame) {
    const reply = frame.step.result ? ` returned <code>${escapeHtml(frame.step.result)}</code>` : "";
    status.className = "status";
    status.innerHTML = `<span class="badge">Line ${frame.step.line}</span><span><code>${escapeHtml(frame.step.name)}</code>${reply}</span>`;
  } else {
    status.className = "status";
    status.textContent = scenario.status ? "Press play to watch the run." : scenario.description;
  }
}

function where(line) {
  return line ? `Line ${line}: ` : "";
}

function renderOutput() {
  const blocks = [];
  if (state.result?.output) blocks.push(["Build output", state.result.output]);
  const scenario = state.result?.scenarios?.[state.scenario];
  if (scenario?.stderr) blocks.push(["Errors", scenario.stderr]);
  if (scenario?.stdout) blocks.push(["Printed output", scenario.stdout]);

  $("output").innerHTML = blocks.length
    ? blocks.map(([title, text]) => `<h3>${title}</h3><pre>${escapeHtml(text.trimEnd())}</pre>`).join("")
    : `<p class="empty">${state.result ? "Your code printed nothing in this scenario." : "Run your code to see what it prints."}</p>`;
}

function showPanel(name) {
  for (const tab of $("info-tabs").children) tab.classList.toggle("active", tab.dataset.panel === name);
  $("instructions").hidden = name !== "instructions";
  $("output").hidden = name !== "output";
}

async function run() {
  if (state.running || state.replay) return;
  state.running = true;
  state.file = "main";
  renderFileTabs();
  showFile();
  $("run-button").classList.add("running");
  $("run-button").disabled = true;
  $("run-button").querySelector(".label").textContent = "Running";
  state.player?.pause();
  updateFromPlayer();

  try {
    const result = await getJSON("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ world: state.world, project: state.project, language: state.language, code: editor.value })
    });
    state.running = false;
    showResult(result);
  } catch (error) {
    state.running = false;
    showResult({ status: "error", message: "The run couldn't start.", output: String(error.message || error), scenarios: [] });
  } finally {
    $("run-button").classList.remove("running");
    $("run-button").disabled = false;
    $("run-button").querySelector(".label").textContent = "Run code";
  }
}

function showResult(result) {
  state.result = result;
  const firstProblem = result.scenarios.findIndex((scenario) => scenario.status !== "pass");
  const needsOutput = result.scenarios.length === 0 || result.scenarios.some((scenario) => scenario.status === "error" && !scenario.error);
  showPanel(needsOutput ? "output" : "instructions");
  showScenario(Math.max(firstProblem, 0), true);
}

function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

start();
