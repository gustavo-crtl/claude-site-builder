import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES_DIR = join(REPO_ROOT, "examples", "pages");
export const SCRIPT = join(REPO_ROOT, "plugins", "site-builder", "scripts", "site.mjs");

/** Exemplos de página: page.html + headers.json + expected.json. */
export function examplePages() {
  return readdirSync(PAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const dir = join(PAGES_DIR, entry.name);
      return {
        name: entry.name,
        dir,
        html: readFileSync(join(dir, "page.html"), "utf8"),
        headers: JSON.parse(readFileSync(join(dir, "headers.json"), "utf8")),
        expected: JSON.parse(readFileSync(join(dir, "expected.json"), "utf8")),
      };
    });
}
