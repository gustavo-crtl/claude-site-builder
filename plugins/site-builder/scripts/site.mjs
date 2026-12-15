#!/usr/bin/env node
// Linha de comando do site-builder. Sem dependências (Node 18+).
//
//   node site.mjs fetch <url> [--probe] [--out <arquivo>]
//       Lê uma página pública (um único GET) e grava o relatório.
//       --probe: depois, só o status de até 6 endereços do mesmo site
//       (sitemaps, robots.txt, RSS e links do menu).
//   node site.mjs analyze --html <arquivo> [--headers <arquivo.json>] [--url <url>] [--browser] [--out <arquivo>]
//       Mesmo relatório, a partir de um HTML salvo. Não acessa a internet.
//       --browser: o HTML veio do navegador depois de a página carregar (plano B
//       quando o fetch falha); o relatório marca source "browser" e avisa.
//       O --headers aceita também { "headers": {...}, "probe": [...] }, o JSON
//       que o navegador devolve com o probe feito dentro da página.
//
// Sem --out, o JSON vai para a saída padrão. Com --out, vai para o arquivo e a
// saída padrão recebe um resumo de uma linha.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchPage, probeSite } from "./lib/fetch-page.mjs";
import { parseHtml } from "./lib/html.mjs";
import { analyzePage } from "./lib/analyze.mjs";

const USAGE = [
  "Usage:",
  "  node site.mjs fetch <url> [--probe] [--out <file>]",
  "  node site.mjs analyze --html <file> [--headers <file.json>] [--url <url>] [--browser] [--out <file>]",
].join("\n");

export function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, url: null, out: null, html: null, headers: null, browser: false, probe: false };
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i];
    const value = rest[i + 1];
    const hasValue = value !== undefined && !value.startsWith("--");
    if (["--out", "--html", "--headers", "--url"].includes(flag) && hasValue) {
      options[flag.slice(2)] = value;
      i += 1;
    } else if (flag === "--browser" && command === "analyze") {
      options.browser = true;
    } else if (flag === "--probe" && command === "fetch") {
      options.probe = true;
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

/** Cabeçalhos salvos: o objeto simples ou { headers, probe } (vindo do navegador). */
export function readHeadersFile(path) {
  if (!path) return { headers: {}, probe: undefined };
  const data = JSON.parse(readFileSync(resolve(path), "utf8"));
  if (data && typeof data.headers === "object" && !Array.isArray(data.headers)) {
    return { headers: data.headers, probe: Array.isArray(data.probe) ? data.probe : undefined };
  }
  return { headers: data, probe: undefined };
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
    report.probe ? `Checked ${report.probe.length} more addresses: ${report.probe.map((item) => `${item.path} ${item.status ?? item.error}`).join(", ")}.` : "",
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
    const probe = options.probe ? await probeSite(response.finalUrl, parseHtml(response.body, response.finalUrl).navLinks) : undefined;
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
      probe,
    });
  } else if (options.command === "analyze") {
    const html = readFileSync(resolve(options.html), "utf8");
    const { headers, probe } = readHeadersFile(options.headers);
    report = analyzePage({ html, headers, url: options.url, source: options.browser ? "browser" : "file", probe });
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
