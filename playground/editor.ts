const KEYWORDS: Record<string, string> = {
  ruby: "def end if elsif else unless while until loop do times each return true false nil require_relative break next",
  go: "package import func for if else switch case default return var const range true false nil break continue",
  bash: "if then elif else fi while until for do done function source return true false in",
  csharp: "using static void int bool string var for foreach in while if else return true false new break continue",
  fsharp: "open let for in do while if then elif else true false not rec fun",
  python: "def if elif else while for in not and or return True False None from import break continue pass range",
  java: "import static public private class void int boolean String var for while if else return true false null new break continue final",
  javascript: "function const let var for of in while if else return true false null undefined new break continue"
};

const COMMENT: Record<string, string> = { ruby: "#", bash: "#", python: "#" };

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlight(code: string, language: string): string {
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
const PADDING_LEFT = 16;
const TAB_SIZE = 4;
const ARROW_OFFSET = 30;

const ERROR_ICON = `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" /><path d="M12 7V13" stroke="currentColor" stroke-width="2" stroke-linecap="round" /><circle cx="12" cy="16.5" r="1" fill="currentColor" /></svg>`;

export class Editor {
  onTooltipClosed?: () => void;
  private readonly gutter: HTMLElement;
  private readonly marker: HTMLElement;
  private readonly pre: HTMLElement;
  private readonly textarea: HTMLTextAreaElement;
  private readonly surface: HTMLElement;
  private readonly tooltip: HTMLElement;
  private language = "ruby";
  private line = 0;
  private failed = false;
  private tooltipLine = 0;
  private tooltipKey: string | null = null;
  private measured = 0;

  constructor(
    private readonly root: HTMLElement,
    onChange: (code: string) => void
  ) {
    root.innerHTML = `<div class="gutter"></div><div class="surface"><div class="marker"></div><pre></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea><div class="tooltip" hidden><div class="tooltip-arrow"></div><div class="tooltip-box"><button class="tooltip-close" aria-label="Close tooltip">×</button><div class="tooltip-title"></div><div class="tooltip-content"></div></div></div></div>`;
    this.gutter = root.querySelector(".gutter")!;
    this.marker = root.querySelector(".marker")!;
    this.pre = root.querySelector("pre")!;
    this.textarea = root.querySelector("textarea")!;
    this.surface = root.querySelector(".surface")!;
    this.tooltip = root.querySelector(".tooltip")!;
    this.tooltip.querySelector(".tooltip-close")!.addEventListener("click", () => {
      this.hideTooltip();
      this.onTooltipClosed?.();
    });
    new ResizeObserver(() => this.placeTooltip()).observe(this.surface);

    this.textarea.addEventListener("input", () => {
      this.render();
      onChange(this.textarea.value);
    });
    this.textarea.addEventListener("scroll", () => this.syncScroll());
    this.textarea.addEventListener("keydown", (event) => this.onKey(event));
  }

  get value(): string {
    return this.textarea.value;
  }

  set(code: string, language: string, readOnly: boolean): void {
    this.language = language;
    this.textarea.value = code;
    this.textarea.readOnly = readOnly;
    this.root.classList.toggle("readonly", readOnly);
    this.textarea.scrollTop = 0;
    this.textarea.scrollLeft = 0;
    this.line = 0;
    this.hideTooltip();
    this.render();
  }

  // Shows an error next to a line, with an arrow that points at the line.
  showTooltip(line: number, title: string, html: string): void {
    const key = `${line}|${title}|${html}`;
    if (this.tooltipKey === key) return;
    this.tooltipKey = key;
    this.tooltipLine = line;
    this.tooltip.querySelector(".tooltip-title")!.innerHTML = `${ERROR_ICON}<span></span>`;
    this.tooltip.querySelector(".tooltip-title span")!.textContent = title;
    this.tooltip.querySelector(".tooltip-content")!.innerHTML = html;
    this.tooltip.hidden = false;
    this.placeTooltip();
  }

  hideTooltip(): void {
    this.tooltipKey = null;
    this.tooltipLine = 0;
    this.tooltip.hidden = true;
  }

  private characterWidth(): number {
    if (!this.measured) {
      const probe = document.createElement("span");
      probe.textContent = "0".repeat(50);
      probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
      this.pre.append(probe);
      this.measured = probe.getBoundingClientRect().width / 50;
      probe.remove();
    }
    return this.measured;
  }

  private placeTooltip(): void {
    if (this.tooltipLine === 0) return;
    const { scrollTop, scrollLeft } = this.textarea;
    const lineTop = PADDING + (this.tooltipLine - 1) * LINE_HEIGHT - scrollTop;
    const visible = lineTop > -LINE_HEIGHT && lineTop < this.surface.clientHeight;
    this.tooltip.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;

    const width = Math.min(440, this.surface.clientWidth - 48);
    this.tooltip.style.width = `${width}px`;

    const lowest = this.surface.clientHeight - this.tooltip.offsetHeight - 12;
    const top = Math.max(8, Math.min(lineTop + LINE_HEIGHT / 2 - ARROW_OFFSET, lowest));

    // The tooltip sits to the right of the longest line it would otherwise cover.
    const lines = this.textarea.value.split("\n");
    const first = Math.floor((top + scrollTop - PADDING) / LINE_HEIGHT);
    const last = Math.floor((top + this.tooltip.offsetHeight + scrollTop - PADDING) / LINE_HEIGHT);
    const longest = Math.max(0, ...lines.slice(Math.max(first, 0), last + 1).map((line) => line.replace(/\t/g, " ".repeat(TAB_SIZE)).length));
    const afterText = PADDING_LEFT + longest * this.characterWidth() - scrollLeft + 28;
    const left = Math.max(24, Math.min(afterText, this.surface.clientWidth - width - 16));

    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
    this.tooltip.querySelector<HTMLElement>(".tooltip-arrow")!.style.top = `${lineTop + LINE_HEIGHT / 2 - top - 7}px`;
  }

  showLine(line: number, failed = false): void {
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

  private render(): void {
    this.pre.innerHTML = highlight(this.textarea.value, this.language);
    const lines = this.textarea.value.split("\n").length;
    this.gutter.innerHTML = Array.from({ length: lines }, (_, index) => `<div>${index + 1}</div>`).join("");
    this.renderLine();
    this.syncScroll();
  }

  private renderLine(): void {
    for (const row of this.gutter.querySelectorAll(".current")) row.className = "";
    const row = this.gutter.children[this.line - 1];
    this.marker.style.display = row ? "block" : "none";
    this.marker.classList.toggle("failed", this.failed);
    if (row) row.className = this.failed ? "current failed" : "current";
    this.syncScroll();
  }

  private syncScroll(): void {
    const { scrollTop, scrollLeft } = this.textarea;
    this.pre.scrollTop = scrollTop;
    this.pre.scrollLeft = scrollLeft;
    this.gutter.scrollTop = scrollTop;
    this.marker.style.top = `${PADDING + (this.line - 1) * LINE_HEIGHT - scrollTop}px`;
    this.placeTooltip();
  }

  private onKey(event: KeyboardEvent): void {
    if (this.textarea.readOnly) return;
    const { selectionStart: start, selectionEnd: end, value } = this.textarea;

    if (event.key === "Tab") {
      event.preventDefault();
      this.insert(this.language === "go" ? "\t" : "  ");
    } else if (event.key === "Enter" && !event.metaKey && !event.ctrlKey && start === end) {
      event.preventDefault();
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const indent = value.slice(lineStart, start).match(/^[ \t]*/)![0];
      this.insert("\n" + indent);
    }
  }

  private insert(text: string): void {
    this.textarea.setRangeText(text, this.textarea.selectionStart, this.textarea.selectionEnd, "end");
    this.textarea.dispatchEvent(new Event("input"));
  }
}
