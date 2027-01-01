// What the website's editor page takes from the worlds: each world's rules and
// drawing code, the browser host that runs JavaScript in the page, and the
// types of the record of a run and of the drawing code. The player, which
// plays the record, belongs to the website.
//
// package.json makes this file the package's entry, so the website can import
// it as @exercism/worlds. `npm run build` also bundles it into
// dist/browser/index.js, beside the worker and each world's stylesheet and
// images, for a page that loads the worlds at a commit.

export * from "../core/result";
export type * from "../core/animator";
export type * from "../core/world";
export { worlds } from "../worlds";
export { animators } from "../worlds/animators";
export { runInBrowser, type BrowserRun } from "./host";
