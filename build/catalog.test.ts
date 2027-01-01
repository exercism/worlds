import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { bundleCatalog } from "./catalog";

const root = join(import.meta.dirname, "..");

// With no comment marker the editor would colour every line as a comment.
test("every language has its editor settings", async () => {
  const { catalog } = await bundleCatalog(root);
  for (const language of catalog.languages) {
    assert.ok(language.editor?.keywords && language.editor?.comment, `${language.slug} has no editor.keywords or no editor.comment in its config.json`);
  }
});
