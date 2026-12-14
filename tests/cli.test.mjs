import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArguments } from "../plugins/site-builder/scripts/site.mjs";
import { PAGES_DIR, SCRIPT } from "./helpers.mjs";

const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });

test("parseArguments reads both commands", () => {
  assert.deepEqual(parseArguments(["fetch", "exemplo.com", "--out", "a.json"]), {
    command: "fetch", url: "exemplo.com", out: "a.json", html: null, headers: null,
  });
  assert.equal(parseArguments(["analyze", "--html", "p.html", "--url", "https://x.example/"]).url, "https://x.example/");
  assert.throws(() => parseArguments(["fetch"]), /needs an address/);
  assert.throws(() => parseArguments(["analyze"]), /needs --html/);
  assert.throws(() => parseArguments(["analyze", "--html", "p.html", "--nope"]), /Unknown/);
});

test("analyze writes the report and prints a one-line summary", () => {
  const dir = mkdtempSync(join(tmpdir(), "site-builder-"));
  try {
    const out = join(dir, ".site", "reference.json");
    const page = join(PAGES_DIR, "nextjs-saas");
    const result = run("analyze", "--html", join(page, "page.html"), "--headers", join(page, "headers.json"), "--url", "https://agendinha.example/", "--out", out);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Built with: Next\.js\. Hosting: Vercel\. Payment: Stripe\./);
    const report = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(report.source, "file");
    assert.equal(report.page.title, "Agendinha – agenda online para salões");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("fetch refuses a local address with exit code 1", () => {
  const result = run("fetch", "http://127.0.0.1:9/");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Private or local/);
});

test("wrong usage exits with code 2", () => {
  assert.equal(run().status, 2);
  assert.equal(run("explode").status, 2);
});
