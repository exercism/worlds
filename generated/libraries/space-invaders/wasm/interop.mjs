// Passes a call to one of a world's functions to the engine, and returns the reply.
import { openSync, readFileSync, readSync, writeSync } from "node:fs";
import { lineTable } from "./lines.mjs";

const calls = openSync(process.env.INTEROP_CALLS, "w");
const replies = openSync(process.env.INTEROP_REPLIES, "r");
const byte = Buffer.alloc(1);

function readReply() {
  const bytes = [];
  while (readSync(replies, byte, 0, 1, null) === 1 && byte[0] !== 10) {
    bytes.push(byte[0]);
  }
  return Buffer.from(bytes).toString();
}

let table;

function lines() {
  if (!table) {
    try {
      table = lineTable(
        readFileSync(new URL("./main.wat", import.meta.url), "utf8"),
        readFileSync(new URL("./main.wasm", import.meta.url))
      );
    } catch {
      table = { calls: new Map(), functions: [] };
    }
  }
  return table;
}

// The nearest WebAssembly frame is written as wasm://wasm/187cc1aa:wasm-function[3]:0x5d,
// and 0x5d is where its instruction sits in main.wasm.
function wasmOffset(stack) {
  const frame = /:wasm-function\[\d+\]:0x([0-9a-f]+)/.exec(stack ?? "");
  return frame ? parseInt(frame[1], 16) : -1;
}

// A test runner that builds main.wasm with its own line table sets
// globalThis.worldsRunner, which knows the line of every instruction, and
// sends the runner's events before each call so they stay in order.
const testRunner = globalThis.worldsRunner;

function callerLine() {
  const stack = new Error().stack;
  return testRunner?.line(stack) ?? lines().calls.get(wasmOffset(stack)) ?? 0;
}

export function exec(name, ...args) {
  testRunner?.flush();
  writeSync(calls, [name, callerLine(), ...args].join("\t") + "\n");

  const reply = readReply();
  const tab = reply.indexOf("\t");
  const status = tab === -1 ? reply : reply.slice(0, tab);
  if (status === "done") process.exit(0);
  if (status !== "ok") process.exit(1);
  return tab === -1 ? "" : reply.slice(tab + 1);
}

// A program reads a string as bytes in its memory, so a function that returns
// one writes it where the program asked and returns how many bytes it wrote.
export function writeString(runner, offset, capacity, text) {
  const target = new Uint8Array(runner.exports.mem.buffer, offset, capacity);
  return new TextEncoder().encodeInto(text, target).written;
}

// A trap, such as unreachable or a read outside the memory, gets its line from
// the test runner's table. With no table, it has no line of its own, so the
// message names the function it happened in.
process.on("uncaughtException", (error) => {
  const line = testRunner?.line(error?.stack);
  if (line) {
    console.error(`${error.name}: ${error.message}`);
    console.error(`    at main.wat:${line}`);
    process.exit(1);
  }
  const offset = wasmOffset(error?.stack);
  const inside = lines().functions.find((f) => f.start <= offset && offset < f.end);
  if (!inside) {
    console.error(error?.stack ?? error);
  } else {
    console.error(`${error.name}: ${error.message}`);
    console.error(`    in the function that starts at main.wat:${inside.line}`);
  }
  process.exit(1);
});

exec("program_started");
