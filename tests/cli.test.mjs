import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArguments } from "../plugins/site-builder/scripts/site.mjs";
import { PAGES_DIR, SCRIPT } from "./helpers.mjs";

const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });

test("parseArguments reads both commands", () => {
  assert.deepEqual(parseArguments(["fetch", "exemplo.com", "--out", "a.json"]), {
    command: "fetch", url: "exemplo.com", out: "a.json", html: null, headers: null, browser: false, probe: false,
  });
  assert.equal(parseArguments(["fetch", "exemplo.com", "--probe"]).probe, true);
  assert.throws(() => parseArguments(["analyze", "--html", "p.html", "--probe"]), /Unknown/);
  assert.equal(parseArguments(["analyze", "--html", "p.html", "--browser"]).browser, true);
  assert.throws(() => parseArguments(["fetch", "exemplo.com", "--browser"]), /Unknown/);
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

test("analyze --browser marks the source and warns that scripts may have changed the page", () => {
  const page = join(PAGES_DIR, "astro-portfolio");
  const result = run("analyze", "--html", join(page, "page.html"), "--headers", join(page, "headers.json"), "--url", "https://portfolio.example/", "--browser");
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.source, "browser");
  assert.ok(report.warnings.some((warning) => /read in a browser after the page loaded/.test(warning)));
  // Os cabeçalhos do --headers continuam valendo no modo navegador.
  assert.ok(report.detections.hosting.length > 0);
});

test("analyze without --browser keeps source file and no browser warning", () => {
  const page = join(PAGES_DIR, "astro-portfolio");
  const report = JSON.parse(run("analyze", "--html", join(page, "page.html"), "--headers", join(page, "headers.json")).stdout);
  assert.equal(report.source, "file");
  assert.ok(!report.warnings.some((warning) => /browser/.test(warning)));
});

test("analyze --headers takes the browser JSON with headers and probe", () => {
  const dir = mkdtempSync(join(tmpdir(), "site-builder-"));
  try {
    const page = join(PAGES_DIR, "astro-portfolio");
    const browserJson = join(dir, "headers.json");
    writeFileSync(browserJson, JSON.stringify({
      headers: JSON.parse(readFileSync(join(page, "headers.json"), "utf8")),
      probe: [{ path: "/sitemap-index.xml", status: 200 }, { path: "/rss.xml", status: 404 }],
    }));
    const result = run("analyze", "--html", join(page, "page.html"), "--headers", browserJson, "--browser");
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.ok(report.detections.hosting.some((item) => item.name === "Cloudflare"));
    assert.deepEqual(report.probe, [{ path: "/sitemap-index.xml", status: 200 }, { path: "/rss.xml", status: 404 }]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("analyze without probe data leaves the probe field out of the report", () => {
  const page = join(PAGES_DIR, "astro-portfolio");
  const report = JSON.parse(run("analyze", "--html", join(page, "page.html"), "--headers", join(page, "headers.json")).stdout);
  assert.equal("probe" in report, false);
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
