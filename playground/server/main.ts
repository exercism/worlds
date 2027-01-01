// Serves a page that runs and plays every project in every language. It stands in for the website's editor page.

import { serve } from "./server";

const FLAGS: Record<string, string> = {
  port: "the port to listen on (4400)",
  folder: "a folder made by `engine new`, to run and play its solution",
  runners: 'the folder that holds the test runners\' checkouts for "Run locally", when they aren\'t beside this repo',
  origin: "a page that may call the playground's API, such as the website in development (http://local.exercism.io:3020)"
};

// Reads -name value and --name value, as Go's flags did.
function parse(args: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (let index = 0; index < args.length; index++) {
    const [name, inline] = args[index].replace(/^--?/, "").split(/=(.*)/s);
    if (!args[index].startsWith("-") || !(name in FLAGS)) {
      const usage = Object.entries(FLAGS).map(([flag, description]) => `  -${flag} <value>\n        ${description}`);
      console.error(`Usage: npm start -- [flags]\n\n${usage.join("\n")}`);
      process.exit(2);
    }
    values[name] = inline ?? args[++index] ?? "";
  }
  return values;
}

const flags = parse(process.argv.slice(2));
serve({
  port: Number(flags.port ?? 4400),
  folder: flags.folder ?? "",
  runners: flags.runners ?? "",
  origin: flags.origin ?? "http://local.exercism.io:3020"
}).catch((error: Error) => {
  console.error("playground:", error.message);
  process.exit(1);
});
