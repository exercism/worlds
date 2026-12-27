// Finds the line of main.wat that each call instruction in main.wasm was written on.
//
// main.wasm holds no line numbers. The functions are in the same order in both
// files, and so are the calls inside a function once folded instructions are
// read operands first. So the calls of each function are listed from the text
// and from the binary, and the two lists are matched up.

const CALLS = new Set(["call", "call_indirect", "call_ref", "return_call", "return_call_indirect", "return_call_ref"]);

// What these hold runs in the order it is written. In any other folded
// instruction, such as (i32.add (call $a) (call $b)), the operands run first.
const IN_ORDER = new Set(["func", "block", "loop", "if", "then", "else", "try", "do", "catch", "catch_all", "try_table"]);

// Reads the text into nested lists. A word is { text, line }, and a list is { line, items }.
function read(source) {
  const top = { line: 1, items: [] };
  const open = [top];
  let line = 1;
  let at = 0;

  while (at < source.length) {
    const char = source[at];
    if (char === "\n") {
      line++;
      at++;
    } else if (source.startsWith(";;", at)) {
      const end = source.indexOf("\n", at);
      at = end === -1 ? source.length : end;
    } else if (source.startsWith("(;", at)) {
      let depth = 1;
      at += 2;
      while (at < source.length && depth > 0) {
        if (source.startsWith("(;", at)) {
          depth++;
          at += 2;
        } else if (source.startsWith(";)", at)) {
          depth--;
          at += 2;
        } else {
          if (source[at] === "\n") line++;
          at++;
        }
      }
    } else if (char === "(") {
      const list = { line, items: [] };
      open.at(-1).items.push(list);
      open.push(list);
      at++;
    } else if (char === ")") {
      if (open.length > 1) open.pop();
      at++;
    } else if (char === '"') {
      const start = line;
      at++;
      while (at < source.length && source[at] !== '"') {
        if (source[at] === "\\") at++;
        if (source[at] === "\n") line++;
        at++;
      }
      at++;
      open.at(-1).items.push({ text: '"', line: start });
    } else if (/\s/.test(char)) {
      at++;
    } else {
      const start = at;
      at++;
      while (at < source.length && !/[\s()";]/.test(source[at])) at++;
      open.at(-1).items.push({ text: source.slice(start, at), line });
    }
  }
  return top.items;
}

function collectCalls(list, calls) {
  const [head, ...rest] = list.items;
  const inOrder = IN_ORDER.has(head?.text);
  for (const item of rest) {
    if (item.items) collectCalls(item, calls);
    else if (inOrder && CALLS.has(item.text)) calls.push(item.line);
  }
  if (!inOrder && CALLS.has(head?.text)) calls.push(head.line);
}

// Each function that has a body, with its first line and the lines of its calls.
function textFunctions(source) {
  let fields = read(source);
  if (fields.length === 1 && fields[0].items?.[0]?.text === "module") fields = fields[0].items;

  const functions = [];
  for (const field of fields) {
    if (field.items?.[0]?.text !== "func") continue;
    if (field.items.some((item) => item.items?.[0]?.text === "import")) continue;
    const calls = [];
    collectCalls(field, calls);
    functions.push({ line: field.line, calls });
  }
  return functions;
}

// Each function body in the binary, with where it starts and ends and where its calls are.
function binaryFunctions(bytes) {
  let at = 8;

  const number = () => {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      byte = bytes[at++];
      result += (byte & 0x7f) * 2 ** shift;
      shift += 7;
    } while (byte & 0x80);
    return result;
  };
  const skip = (count = 1) => {
    for (; count > 0; count--) number();
  };
  // A reference to a type is written as one of these two bytes and then the type.
  const valueType = () => {
    const byte = bytes[at++];
    if (byte === 0x63 || byte === 0x64) skip();
  };
  const blockType = () => {
    if (bytes[at] === 0x63 || bytes[at] === 0x64) valueType();
    else skip();
  };
  const memoryArgument = () => {
    if (number() & 0x40) skip();
    skip();
  };

  const functions = [];
  while (at < bytes.length) {
    const section = bytes[at++];
    const size = number();
    if (section !== 10) {
      at += size;
      continue;
    }

    for (let count = number(); count > 0; count--) {
      const size = number();
      const body = { start: at, end: at + size, calls: [] };
      for (let groups = number(); groups > 0; groups--) {
        skip();
        valueType();
      }

      while (at < body.end) {
        const offset = at;
        const opcode = bytes[at++];
        if (opcode === 0x10 || opcode === 0x12 || opcode === 0x14 || opcode === 0x15) {
          body.calls.push(offset);
          skip();
        } else if (opcode === 0x11 || opcode === 0x13) {
          body.calls.push(offset);
          skip(2);
        } else if (opcode >= 0x02 && opcode <= 0x04) blockType();
        else if (opcode === 0x06) blockType();
        else if (opcode === 0x1f) {
          blockType();
          for (let catches = number(); catches > 0; catches--) skip(bytes[at++] < 2 ? 2 : 1);
        } else if (opcode >= 0x07 && opcode <= 0x09) skip();
        else if (opcode === 0x0c || opcode === 0x0d || opcode === 0x18) skip();
        else if (opcode === 0x0e) skip(number() + 1);
        else if (opcode === 0x1c) {
          for (let types = number(); types > 0; types--) valueType();
        } else if (opcode >= 0x20 && opcode <= 0x26) skip();
        else if (opcode >= 0x28 && opcode <= 0x3e) memoryArgument();
        else if (opcode === 0x3f || opcode === 0x40) skip();
        else if (opcode === 0x41 || opcode === 0x42) skip();
        else if (opcode === 0x43) at += 4;
        else if (opcode === 0x44) at += 8;
        else if (opcode === 0xd0 || opcode === 0xd2 || opcode === 0xd5 || opcode === 0xd6) skip();
        else if (opcode === 0xfc) {
          const kind = number();
          if (kind >= 8) skip([2, 1, 2, 1, 2, 1, 2, 1, 1, 1][kind - 8] ?? 0);
        } else if (opcode === 0xfd) {
          const kind = number();
          if (kind <= 11 || kind === 92 || kind === 93) memoryArgument();
          else if (kind === 12 || kind === 13) at += 16;
          else if (kind >= 21 && kind <= 34) at += 1;
          else if (kind >= 84 && kind <= 91) {
            memoryArgument();
            at += 1;
          }
        } else if (opcode === 0xfb || opcode === 0xfe) {
          throw new Error("an instruction this file can't read");
        }
      }
      if (at !== body.end) throw new Error("a function body ended in the wrong place");
      functions.push(body);
    }
  }
  return functions;
}

// Returns a map from where a call is in the binary to its line in the text,
// and each function's place in the binary with its first line.
// A function is left out of the map if its two lists of calls differ in length.
export function lineTable(source, bytes) {
  const text = textFunctions(source);
  const binary = binaryFunctions(bytes);
  const table = { calls: new Map(), functions: [] };
  if (text.length !== binary.length) return table;

  binary.forEach((body, index) => {
    table.functions.push({ start: body.start, end: body.end, line: text[index].line });
    if (body.calls.length !== text[index].calls.length) return;
    body.calls.forEach((offset, call) => table.calls.set(offset, text[index].calls[call]));
  });
  return table;
}
