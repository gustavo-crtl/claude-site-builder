#!/usr/bin/env node
// Linha de comando do site-builder. Sem dependências (Node 18+).
//
//   node site.mjs fetch <url> [--out <arquivo>]
//       Lê uma página pública (um único GET) e grava o relatório.
//   node site.mjs analyze --html <arquivo> [--headers <arquivo.json>] [--url <url>] [--out <arquivo>]
//       Mesmo relatório, a partir de um HTML salvo. Não acessa a internet.
//
// Sem --out, o JSON vai para a saída padrão. Com --out, vai para o arquivo e a
// saída padrão recebe um resumo de uma linha.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchPage } from "./lib/fetch-page.mjs";
import { analyzePage } from "./lib/analyze.mjs";

const USAGE = [
  "Usage:",
  "  node site.mjs fetch <url> [--out <file>]",
  "  node site.mjs analyze --html <file> [--headers <file.json>] [--url <url>] [--out <file>]",
].join("\n");

export function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, url: null, out: null, html: null, headers: null };
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i];
    const value = rest[i + 1];
    const hasValue = value !== undefined && !value.startsWith("--");
    if (["--out", "--html", "--headers", "--url"].includes(flag) && hasValue) {
      options[flag.slice(2)] = value;
      i += 1;
    } else if (!flag.startsWith("--") && command === "fetch" && !options.url) {
      options.url = flag;
    } else {
      throw new Error(`Unknown or incomplete option: ${flag}`);
    }
  }
  if (command === "fetch" && !options.url) throw new Error("fetch needs an address.");
  if (command === "analyze" && !options.html) throw new Error("analyze needs --html <file>.");
  return options;
}

export function summaryLine(report) {
  const names = (category) => report.detections[category].map((item) => item.name).join(", ") || "none seen";
  return [
    `Read ${report.finalUrl || "saved page"}${report.status ? ` (HTTP ${report.status})` : ""}.`,
    `Built with: ${names("framework")}.`,
    `Hosting: ${names("hosting")}.`,
    `Payment: ${names("payment")}.`,
    `Login: ${names("auth")}.`,
    `Analytics: ${names("analytics")}.`,
    report.warnings.length ? `Warnings: ${report.warnings.length}.` : "",
  ].filter(Boolean).join(" ");
}

async function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  let report;
  if (options.command === "fetch") {
    let response;
    try {
      response = await fetchPage(options.url);
    } catch (error) {
      console.error(`Could not read ${options.url}: ${error.message}`);
      return 1;
    }
    report = analyzePage({
      html: response.body,
      headers: response.headers,
      url: response.finalUrl,
      requestedUrl: response.requestedUrl,
      status: response.status,
      redirects: response.redirects,
      bytes: response.bytes,
      truncated: response.truncated,
      contentType: response.contentType,
      source: "fetch",
    });
  } else if (options.command === "analyze") {
    const html = readFileSync(resolve(options.html), "utf8");
    const headers = options.headers ? JSON.parse(readFileSync(resolve(options.headers), "utf8")) : {};
    report = analyzePage({ html, headers, url: options.url, source: "file" });
  } else {
    console.error(USAGE);
    return 2;
  }
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (options.out) {
    const outPath = resolve(options.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, json, "utf8");
    console.log(summaryLine(report));
  } else {
    process.stdout.write(json);
  }
  return 0;
}

// Só roda quando chamado direto (os testes importam parseArguments).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
