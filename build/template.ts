// Renders a language's templates. The templates are written in the syntax of
// Go's text/template, because language maintainers already know it. This file
// implements the part of that syntax the templates use, with Go's rules for
// trimming spaces, scoping variables and deciding what is true.
//
// Data is read as Go reads it: a field is a property, and a property that is
// a function is a method, which is called with no arguments.

interface Control {
  kind: "if" | "range" | "with";
  pipe: Pipe;
  list: Node[];
  otherwise: Node[] | null;
}

type Node = { kind: "text"; text: string } | { kind: "action"; pipe: Pipe } | Control | { kind: "template"; name: string; pipe: Pipe | null };

interface Pipe {
  declare: string[];
  // True for `$x = value`, which sets a variable that already exists.
  assign: boolean;
  commands: Term[][];
}

type Term =
  | { kind: "field"; path: string[] }
  | { kind: "variable"; name: string; path: string[] }
  | { kind: "identifier"; name: string }
  | { kind: "string"; value: string }
  | { kind: "number"; value: number }
  | { kind: "bool"; value: boolean }
  | { kind: "nil" }
  | { kind: "pipe"; pipe: Pipe; path: string[] };

interface Token {
  kind: "field" | "variable" | "identifier" | "string" | "number" | "open" | "close" | "declare" | "assign" | "comma" | "bar";
  text: string;
}

const SPACE = /[ \t\r\n]/;

export class TemplateError extends Error {}

export class Template {
  private readonly templates = new Map<string, Node[]>();
  private readonly main: Node[];

  constructor(
    private readonly name: string,
    source: string
  ) {
    this.main = new Parser(name, source, this.templates).parse();
  }

  render(data: unknown): string {
    const out: string[] = [];
    new Execution(this.name, this.templates, out).run(this.main, data, [{ name: "$", value: data }]);
    return out.join("");
  }
}

export function render(name: string, source: string, data: unknown): string {
  return new Template(name, source).render(data);
}

// Splits the source into text and actions, then builds the tree.
class Parser {
  private readonly items: ({ kind: "text"; text: string } | { kind: "action"; tokens: Token[] })[] = [];
  private position = 0;

  constructor(
    private readonly name: string,
    source: string,
    private readonly templates: Map<string, Node[]>
  ) {
    this.split(source);
  }

  parse(): Node[] {
    const { list, end } = this.list();
    if (end) this.fail(`unexpected {{${end}}}`);
    return list;
  }

  private fail(message: string): never {
    throw new TemplateError(`template: ${this.name}: ${message}`);
  }

  private split(source: string): void {
    let index = 0;
    let trimNext = false;
    while (index < source.length) {
      const open = source.indexOf("{{", index);
      let text = source.slice(index, open === -1 ? source.length : open);
      if (trimNext) text = text.replace(/^[ \t\r\n]+/, "");
      trimNext = false;
      if (open === -1) {
        if (text) this.items.push({ kind: "text", text });
        break;
      }

      let start = open + 2;
      if (source[start] === "-" && SPACE.test(source[start + 1] ?? "")) {
        text = text.replace(/[ \t\r\n]+$/, "");
        start += 1;
      }
      if (text) this.items.push({ kind: "text", text });

      const { tokens, end, trim } = this.action(source, start);
      trimNext = trim;
      if (tokens.length > 0) this.items.push({ kind: "action", tokens });
      index = end;
    }
  }

  // Reads one action from start, which is just inside its {{.
  private action(source: string, start: number): { tokens: Token[]; end: number; trim: boolean } {
    const tokens: Token[] = [];
    let index = start;
    const closes = (at: number): { end: number; trim: boolean } | null => {
      if (source.startsWith("}}", at)) return { end: at + 2, trim: false };
      if (SPACE.test(source[at] ?? "") && source.startsWith("-}}", at + 1)) return { end: at + 4, trim: true };
      return null;
    };

    while (SPACE.test(source[index] ?? "")) index += 1;
    if (source.startsWith("/*", index)) {
      const finish = source.indexOf("*/", index + 2);
      if (finish === -1) this.fail("unclosed comment");
      const closed = closes(finish + 2);
      if (!closed) this.fail("comment ends before closing delimiter");
      return { tokens: [], ...closed };
    }

    for (;;) {
      const closed = closes(index);
      if (closed) return { tokens, ...closed };
      const char = source[index];
      if (char === undefined) this.fail("unclosed action");
      if (SPACE.test(char)) {
        index += 1;
        continue;
      }
      const rest = source.slice(index);
      let match: RegExpMatchArray | null;
      if (char === '"') {
        match = rest.match(/^"(?:[^"\\\n]|\\.)*"/);
        if (!match) this.fail("unterminated quoted string");
        tokens.push({ kind: "string", text: unquote(match[0]) });
      } else if (char === "`") {
        match = rest.match(/^`[^`]*`/);
        if (!match) this.fail("unterminated raw quoted string");
        tokens.push({ kind: "string", text: match[0].slice(1, -1) });
      } else if ((match = rest.match(/^:=/))) {
        tokens.push({ kind: "declare", text: ":=" });
      } else if ((match = rest.match(/^=/))) {
        tokens.push({ kind: "assign", text: "=" });
      } else if ((match = rest.match(/^[(),|]/))) {
        const kinds = { "(": "open", ")": "close", ",": "comma", "|": "bar" } as const;
        tokens.push({ kind: kinds[match[0] as keyof typeof kinds], text: match[0] });
      } else if ((match = rest.match(/^\$\w*/))) {
        tokens.push({ kind: "variable", text: match[0] });
      } else if ((match = rest.match(/^(?:\.\w+)+|^\./))) {
        tokens.push({ kind: "field", text: match[0] });
      } else if ((match = rest.match(/^[-+]?\d+(?:\.\d+)?/))) {
        tokens.push({ kind: "number", text: match[0] });
      } else if ((match = rest.match(/^\w+/))) {
        tokens.push({ kind: "identifier", text: match[0] });
      } else {
        this.fail(`unexpected ${JSON.stringify(char)} in action`);
      }
      index += match[0].length;
      // A field chain straight after a variable or a closing bracket, as in $x.Name or (index .Args 0).Name.
      if (tokens[tokens.length - 1].kind !== "field" && source[index] === "." && /\w/.test(source[index + 1] ?? "")) {
        const chain = source.slice(index).match(/^(?:\.\w+)+/)![0];
        tokens.push({ kind: "field", text: "&" + chain });
        index += chain.length;
      }
    }
  }

  // Reads nodes until an {{end}} or an {{else}}, and says which one it met.
  private list(): { list: Node[]; end: "end" | "else" | null; elseTokens?: Token[] } {
    const list: Node[] = [];
    while (this.position < this.items.length) {
      const item = this.items[this.position++];
      if (item.kind === "text") {
        list.push(item);
        continue;
      }
      const [first, ...rest] = item.tokens;
      const keyword = first.kind === "identifier" ? first.text : "";
      switch (keyword) {
        case "end":
          return { list, end: "end" };
        case "else":
          return { list, end: "else", elseTokens: rest };
        case "if":
        case "range":
        case "with":
          list.push(this.control(keyword, rest));
          break;
        case "define": {
          if (rest[0]?.kind !== "string") this.fail("define needs a name");
          const body = this.list();
          if (body.end !== "end") this.fail("unexpected {{else}} in define");
          this.templates.set(rest[0].text, body.list);
          break;
        }
        case "template": {
          if (rest[0]?.kind !== "string") this.fail("template needs a name");
          list.push({ kind: "template", name: rest[0].text, pipe: rest.length > 1 ? this.pipe(rest.slice(1)) : null });
          break;
        }
        default:
          list.push({ kind: "action", pipe: this.pipe(item.tokens) });
      }
    }
    return { list, end: null };
  }

  private control(kind: "if" | "range" | "with", tokens: Token[]): Node {
    const pipe = this.pipe(tokens);
    const body = this.list();
    if (body.end === null) this.fail(`unexpected EOF in ${kind}`);
    let otherwise: Node[] | null = null;
    if (body.end === "else") {
      const chained = body.elseTokens!;
      // {{else if x}} and {{else with x}} open a block that shares the {{end}}.
      if (chained.length > 0 && chained[0].kind === "identifier" && (chained[0].text === "if" || chained[0].text === "with")) {
        otherwise = [this.control(chained[0].text, chained.slice(1))];
      } else {
        const rest = this.list();
        if (rest.end !== "end") this.fail(`expected {{end}} in ${kind}`);
        otherwise = rest.list;
      }
    }
    return { kind, pipe, list: body.list, otherwise };
  }

  private pipe(tokens: Token[]): Pipe {
    const pipe: Pipe = { declare: [], assign: false, commands: [] };
    const operator = tokens.findIndex((token) => token.kind === "declare" || token.kind === "assign");
    if (operator !== -1 && tokens.slice(0, operator).every((token) => token.kind === "variable" || token.kind === "comma")) {
      pipe.declare = tokens.slice(0, operator).filter((token) => token.kind === "variable").map((token) => token.text);
      pipe.assign = tokens[operator].kind === "assign";
      tokens = tokens.slice(operator + 1);
    }
    let command: Term[] = [];
    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index];
      if (token.kind === "bar") {
        pipe.commands.push(command);
        command = [];
        continue;
      }
      if (token.kind === "open") {
        let depth = 1;
        let close = index + 1;
        for (; close < tokens.length && depth > 0; close++) {
          if (tokens[close].kind === "open") depth += 1;
          if (tokens[close].kind === "close") depth -= 1;
        }
        if (depth > 0) this.fail("unclosed left paren");
        const inner = this.pipe(tokens.slice(index + 1, close - 1));
        index = close - 1;
        const path = this.chain(tokens, index);
        if (path.length > 0) index += 1;
        command.push({ kind: "pipe", pipe: inner, path });
        continue;
      }
      command.push(this.term(token, tokens, index));
      if (token.kind === "variable" && this.chain(tokens, index).length > 0) index += 1;
    }
    pipe.commands.push(command);
    if (pipe.commands.some((part) => part.length === 0)) this.fail("missing value for command");
    return pipe;
  }

  private chain(tokens: Token[], index: number): string[] {
    const next = tokens[index + 1];
    return next?.kind === "field" && next.text.startsWith("&") ? next.text.slice(2).split(".") : [];
  }

  private term(token: Token, tokens: Token[], index: number): Term {
    switch (token.kind) {
      case "field":
        if (token.text.startsWith("&")) this.fail(`unexpected ${token.text.slice(1)}`);
        return { kind: "field", path: token.text === "." ? [] : token.text.slice(1).split(".") };
      case "variable":
        return { kind: "variable", name: token.text, path: this.chain(tokens, index) };
      case "string":
        return { kind: "string", value: token.text };
      case "number":
        return { kind: "number", value: Number(token.text) };
      case "identifier":
        if (token.text === "true" || token.text === "false") return { kind: "bool", value: token.text === "true" };
        if (token.text === "nil") return { kind: "nil" };
        return { kind: "identifier", name: token.text };
      default:
        this.fail(`unexpected ${JSON.stringify(token.text)} in command`);
    }
  }
}

function unquote(quoted: string): string {
  const escapes: Record<string, string> = { n: "\n", t: "\t", r: "\r", "\\": "\\", '"': '"', "'": "'", a: "\x07", b: "\b", f: "\f", v: "\v" };
  return quoted.slice(1, -1).replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)/g, (_, escape: string) => {
    if (escape.length > 1) return String.fromCharCode(parseInt(escape.slice(1), 16));
    if (!(escape in escapes)) throw new TemplateError(`unknown escape \\${escape}`);
    return escapes[escape];
  });
}

interface Variable {
  name: string;
  value: unknown;
}

// Go's idea of an empty value, which makes an {{if}} false.
export function truth(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") return value !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof GoString) return value.toString() !== "";
  return true;
}

// A string type with methods, such as a name that can be written in camel case.
export class GoString {
  constructor(private readonly value: string) {}

  toString(): string {
    return this.value;
  }
}

function basic(value: unknown): unknown {
  return value instanceof GoString ? value.toString() : value;
}

function print(value: unknown): string {
  if (value === null || value === undefined) return "<no value>";
  if (Array.isArray(value)) return `[${value.map(print).join(" ")}]`;
  return String(basic(value));
}

function compare(name: string, a: unknown, b: unknown): number {
  const left = basic(a);
  const right = basic(b);
  if (typeof left !== typeof right || (typeof left !== "string" && typeof left !== "number" && typeof left !== "boolean")) {
    throw new TemplateError(`error calling ${name}: incompatible types for comparison`);
  }
  if (name !== "eq" && name !== "ne" && typeof left === "boolean") throw new TemplateError(`error calling ${name}: invalid type for comparison`);
  return left === right ? 0 : (left as string | number) < (right as string | number) ? -1 : 1;
}

function sprintf(format: string, args: unknown[]): string {
  let next = 0;
  const take = () => {
    if (next >= args.length) return undefined;
    return args[next++];
  };
  return format.replace(/%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?([a-zA-Z%])/g, (whole, flags: string, width: string | undefined, precision: string | undefined, verb: string) => {
    if (verb === "%") return "%";
    const size = width === "*" ? Number(basic(take())) : width ? Number(width) : 0;
    const limit = precision === "*" ? Number(basic(take())) : precision ? Number(precision) : undefined;
    const value = take();
    if (value === undefined) return `%!${verb}(MISSING)`;
    let text: string;
    switch (verb) {
      case "s":
      case "v":
        text = print(value);
        if (limit !== undefined) text = text.slice(0, limit);
        break;
      case "d":
        text = String(Math.trunc(Number(basic(value))));
        break;
      case "q":
        text = JSON.stringify(String(basic(value)));
        break;
      default:
        throw new TemplateError(`printf: the verb %${verb} isn't supported here`);
    }
    if (text.length >= size) return text;
    const padding = (flags.includes("0") && !flags.includes("-") && verb === "d" ? "0" : " ").repeat(size - text.length);
    return flags.includes("-") ? text + padding : padding + text;
  });
}

type Builtin = (execution: Execution, args: Term[], dot: unknown, vars: Variable[], final: unknown[]) => unknown;

const evaluated =
  (name: string, count: number | null, body: (...values: unknown[]) => unknown): Builtin =>
  (execution, args, dot, vars, final) => {
    const values = [...args.map((arg) => execution.term(arg, dot, vars)), ...final];
    if (count !== null && values.length !== count) throw new TemplateError(`wrong number of args for ${name}: want ${count} got ${values.length}`);
    return body(...values);
  };

const BUILTINS: Record<string, Builtin> = {
  and: (execution, args, dot, vars, final) => {
    let value: unknown;
    for (const arg of args) {
      value = execution.term(arg, dot, vars);
      if (!truth(value)) return value;
    }
    for (const value of final) if (!truth(value)) return value;
    return final.length ? final[final.length - 1] : value;
  },
  or: (execution, args, dot, vars, final) => {
    let value: unknown;
    for (const arg of args) {
      value = execution.term(arg, dot, vars);
      if (truth(value)) return value;
    }
    for (const value of final) if (truth(value)) return value;
    return final.length ? final[final.length - 1] : value;
  },
  not: evaluated("not", 1, (value) => !truth(value)),
  eq: evaluated("eq", null, (first, ...others) => {
    if (others.length === 0) throw new TemplateError("missing argument for comparison");
    return others.some((other) => compare("eq", first, other) === 0);
  }),
  ne: evaluated("ne", 2, (a, b) => compare("ne", a, b) !== 0),
  lt: evaluated("lt", 2, (a, b) => compare("lt", a, b) < 0),
  le: evaluated("le", 2, (a, b) => compare("le", a, b) <= 0),
  gt: evaluated("gt", 2, (a, b) => compare("gt", a, b) > 0),
  ge: evaluated("ge", 2, (a, b) => compare("ge", a, b) >= 0),
  len: evaluated("len", 1, (value) => {
    const item = basic(value);
    if (typeof item === "string") return Buffer.byteLength(item);
    if (Array.isArray(item)) return item.length;
    throw new TemplateError("error calling len: len of this type isn't supported");
  }),
  index: evaluated("index", null, (item, ...indexes) => {
    let value = item;
    for (const index of indexes) {
      if (!Array.isArray(value)) throw new TemplateError("error calling index: can't index this type");
      const position = Number(basic(index));
      if (position < 0 || position >= value.length) throw new TemplateError(`error calling index: index out of range: ${position}`);
      value = value[position];
    }
    return value;
  }),
  slice: evaluated("slice", null, (item, ...bounds) => {
    const value = basic(item);
    if (typeof value !== "string" && !Array.isArray(value)) throw new TemplateError("error calling slice: can't slice this type");
    const [from, to] = bounds.map((bound) => Number(basic(bound)));
    return value.slice(from ?? 0, to ?? value.length);
  }),
  printf: evaluated("printf", null, (format, ...values) => sprintf(String(basic(format)), values)),
  print: evaluated("print", null, (...values) => values.map(print).join("")),
  println: evaluated("println", null, (...values) => values.map(print).join(" ") + "\n")
};

class Execution {
  constructor(
    private readonly name: string,
    private readonly templates: Map<string, Node[]>,
    private readonly out: string[]
  ) {}

  private fail(message: string): never {
    throw new TemplateError(`template: ${this.name}: ${message}`);
  }

  run(list: Node[], dot: unknown, vars: Variable[]): void {
    for (const node of list) {
      switch (node.kind) {
        case "text":
          this.out.push(node.text);
          break;
        case "action": {
          const value = this.pipe(node.pipe, dot, vars);
          if (node.pipe.declare.length === 0) this.out.push(print(value));
          break;
        }
        case "if":
        case "with": {
          const mark = vars.length;
          const value = this.pipe(node.pipe, dot, vars);
          if (truth(value)) this.run(node.list, node.kind === "with" ? value : dot, vars);
          else if (node.otherwise) this.run(node.otherwise, dot, vars);
          vars.length = mark;
          break;
        }
        case "range":
          this.range(node, dot, vars);
          break;
        case "template": {
          const body = this.templates.get(node.name);
          if (!body) this.fail(`no such template ${JSON.stringify(node.name)}`);
          const value = node.pipe ? this.pipe(node.pipe, dot, vars) : null;
          this.run(body, value, [{ name: "$", value }]);
          break;
        }
      }
    }
  }

  private range(node: Control, dot: unknown, vars: Variable[]): void {
    const mark = vars.length;
    const declared = node.pipe.declare;
    const value = basic(this.pipe({ ...node.pipe, declare: [] }, dot, vars));
    let items: [unknown, unknown][];
    if (Array.isArray(value)) items = value.map((item, index) => [index, item]);
    else if (typeof value === "number") items = Array.from({ length: value }, (_, index) => [index, index]);
    else if (value === null || value === undefined) items = [];
    else this.fail("range can't iterate over this value");

    if (items.length === 0) {
      if (node.otherwise) this.run(node.otherwise, dot, vars);
      return;
    }
    for (const [index, item] of items) {
      vars.length = mark;
      if (declared.length === 1) vars.push({ name: declared[0], value: item });
      if (declared.length === 2) vars.push({ name: declared[0], value: index }, { name: declared[1], value: item });
      this.run(node.list, item, vars);
    }
    vars.length = mark;
  }

  private pipe(pipe: Pipe, dot: unknown, vars: Variable[]): unknown {
    let value: unknown;
    pipe.commands.forEach((command, index) => {
      value = this.command(command, dot, vars, index === 0 ? [] : [value]);
    });
    if (pipe.assign) {
      for (const name of pipe.declare) {
        const variable = [...vars].reverse().find((candidate) => candidate.name === name);
        if (!variable) this.fail(`undefined variable: ${name}`);
        variable.value = value;
      }
    } else {
      for (const name of pipe.declare) vars.push({ name, value });
    }
    return value;
  }

  private command(command: Term[], dot: unknown, vars: Variable[], final: unknown[]): unknown {
    const [first, ...args] = command;
    if (first.kind === "identifier") {
      const builtin = BUILTINS[first.name];
      if (!builtin) this.fail(`function ${JSON.stringify(first.name)} not defined`);
      return builtin(this, args, dot, vars, final);
    }
    if (args.length > 0 || final.length > 0) this.fail("a method with arguments isn't supported here");
    return this.term(first, dot, vars);
  }

  term(term: Term, dot: unknown, vars: Variable[]): unknown {
    switch (term.kind) {
      case "field":
        return this.walk(dot, term.path);
      case "variable": {
        const variable = [...vars].reverse().find((candidate) => candidate.name === term.name);
        if (!variable) this.fail(`undefined variable: ${term.name}`);
        return this.walk(variable.value, term.path);
      }
      case "pipe":
        return this.walk(this.pipe(term.pipe, dot, vars), term.path);
      case "string":
      case "number":
      case "bool":
        return term.value;
      case "nil":
        return null;
      case "identifier":
        return this.command([term], dot, vars, []);
    }
  }

  private walk(value: unknown, path: string[]): unknown {
    for (const name of path) {
      if (value === null || value === undefined) this.fail(`nil pointer evaluating .${name}`);
      const found = (value as Record<string, unknown>)[name];
      if (found === undefined) this.fail(`can't evaluate field ${name}`);
      value = typeof found === "function" ? (found as () => unknown).call(value) : found;
    }
    return value;
  }
}
