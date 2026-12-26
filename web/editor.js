const KEYWORDS = {
  ruby: "def end if elsif else unless while until loop do times each return true false nil require_relative break next",
  go: "package import func for if else switch case default return var const range true false nil break continue",
  bash: "if then elif else fi while until for do done function source return true false in",
  csharp: "using static void int bool string var for foreach in while if else return true false new break continue",
  fsharp: "open let for in do while if then elif else true false not rec fun"
};

const COMMENT = { ruby: "#", bash: "#", go: "//", csharp: "//", fsharp: "//" };

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlight(code, language) {
  const keywords = new Set((KEYWORDS[language] || "").split(" "));
  const comment = (COMMENT[language] || "//").replace(/\//g, "\\/");
  const pattern = new RegExp(`(${comment}.*$)|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*')|(\\b\\d+\\b)|([A-Za-z_][A-Za-z0-9_]*)`, "gm");

  let html = "";
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    html += escapeHtml(code.slice(last, match.index));
    const text = escapeHtml(match[0]);
    if (match[1]) html += `<span class="tok-comment">${text}</span>`;
    else if (match[2]) html += `<span class="tok-string">${text}</span>`;
    else if (match[3]) html += `<span class="tok-number">${text}</span>`;
    else if (keywords.has(match[0])) html += `<span class="tok-keyword">${text}</span>`;
    else html += text;
    last = match.index + match[0].length;
  }
  return html + escapeHtml(code.slice(last)) + "\n";
}

const LINE_HEIGHT = 22;
const PADDING = 14;

export class Editor {
  constructor(root, onChange) {
    root.innerHTML = `<div class="gutter"></div><div class="surface"><div class="marker"></div><pre></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea></div>`;
    this.root = root;
    this.gutter = root.querySelector(".gutter");
    this.marker = root.querySelector(".marker");
    this.pre = root.querySelector("pre");
    this.textarea = root.querySelector("textarea");
    this.language = "ruby";
    this.line = 0;
    this.failed = false;

    this.textarea.addEventListener("input", () => {
      this.render();
      onChange(this.textarea.value);
    });
    this.textarea.addEventListener("scroll", () => this.syncScroll());
    this.textarea.addEventListener("keydown", (event) => this.onKey(event));
  }

  get value() {
    return this.textarea.value;
  }

  set(code, language, readOnly) {
    this.language = language;
    this.textarea.value = code;
    this.textarea.readOnly = readOnly;
    this.root.classList.toggle("readonly", readOnly);
    this.textarea.scrollTop = 0;
    this.textarea.scrollLeft = 0;
    this.line = 0;
    this.render();
  }

  showLine(line, failed = false) {
    this.line = line;
    this.failed = failed;
    this.renderLine();
    if (line > 0) {
      const top = PADDING + (line - 1) * LINE_HEIGHT;
      if (top < this.textarea.scrollTop || top + LINE_HEIGHT > this.textarea.scrollTop + this.textarea.clientHeight) {
        this.textarea.scrollTop = top - this.textarea.clientHeight / 2;
      }
    }
  }

  render() {
    this.pre.innerHTML = highlight(this.textarea.value, this.language);
    const lines = this.textarea.value.split("\n").length;
    this.gutter.innerHTML = Array.from({ length: lines }, (_, index) => `<div>${index + 1}</div>`).join("");
    this.renderLine();
    this.syncScroll();
  }

  renderLine() {
    for (const row of this.gutter.querySelectorAll(".current")) row.className = "";
    const row = this.gutter.children[this.line - 1];
    this.marker.style.display = row ? "block" : "none";
    this.marker.classList.toggle("failed", this.failed);
    if (row) row.className = this.failed ? "current failed" : "current";
    this.syncScroll();
  }

  syncScroll() {
    const { scrollTop, scrollLeft } = this.textarea;
    this.pre.scrollTop = scrollTop;
    this.pre.scrollLeft = scrollLeft;
    this.gutter.scrollTop = scrollTop;
    this.marker.style.top = `${PADDING + (this.line - 1) * LINE_HEIGHT - scrollTop}px`;
  }

  onKey(event) {
    if (this.textarea.readOnly) return;
    const { selectionStart: start, selectionEnd: end, value } = this.textarea;

    if (event.key === "Tab") {
      event.preventDefault();
      this.insert(this.language === "go" ? "\t" : "  ");
    } else if (event.key === "Enter" && !event.metaKey && !event.ctrlKey && start === end) {
      event.preventDefault();
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const indent = value.slice(lineStart, start).match(/^[ \t]*/)[0];
      this.insert("\n" + indent);
    }
  }

  insert(text) {
    this.textarea.setRangeText(text, this.textarea.selectionStart, this.textarea.selectionEnd, "end");
    this.textarea.dispatchEvent(new Event("input"));
  }
}
