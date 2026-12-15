// Testes da leitura com um servidor HTTP local. allowPrivate existe só para isso:
// fora dos testes, o guarda recusa localhost.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import zlib from "node:zlib";
import { fetchPage, cleanHeaders, probeSite, probeTargets, PROBE_LIMIT } from "../plugins/site-builder/scripts/lib/fetch-page.mjs";

let server;
let base;
let seenHeaders = {};
const probed = [];

before(async () => {
  server = http.createServer((request, response) => {
    seenHeaders = request.headers;
    const path = request.url;
    probed.push(path);
    if (path === "/page") {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", server: "test-server" });
      response.end("<html><title>Olá</title></html>");
    } else if (path.startsWith("/hop/")) {
      const left = Number(path.split("/")[2]);
      response.writeHead(302, { location: left > 0 ? `/hop/${left - 1}` : "/page" });
      response.end();
    } else if (path === "/big") {
      response.writeHead(200, { "content-type": "text/html" });
      response.end("x".repeat(5000));
    } else if (path === "/slow") {
      response.writeHead(200, { "content-type": "text/html" });
      response.write("<html>");
      // nunca termina: o teste de tempo esgotado fecha a conexão
    } else if (path === "/gzip") {
      response.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
      response.end(zlib.gzipSync("<html><title>Comprimida</title></html>"));
    } else if (path === "/sitemap-index.xml" || path === "/robots.txt" || path === "/feed/" || path === "/sobre") {
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("ok");
    } else if (path === "/feed") {
      response.writeHead(301, { location: "/feed/" });
      response.end();
    } else if (path === "/fora") {
      response.writeHead(302, { location: "https://outro.example/" });
      response.end();
    } else if (path === "/cookie") {
      response.writeHead(200, { "content-type": "text/html", "set-cookie": ["sessao=segredo123; HttpOnly", "tema=escuro"] });
      response.end("<html></html>");
    } else {
      response.writeHead(404, { "content-type": "text/html" });
      response.end("<html><title>Não achei</title></html>");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.closeAllConnections?.();
  server.close();
});

test("reads a page with status, headers and body", async () => {
  const result = await fetchPage(`${base}/page`, { allowPrivate: true });
  assert.equal(result.status, 200);
  assert.equal(result.headers.server, "test-server");
  assert.match(result.body, /<title>Olá<\/title>/);
  assert.equal(result.truncated, false);
  assert.deepEqual(result.redirects, []);
});

test("sends a generic user agent, with nothing about the person", async () => {
  await fetchPage(`${base}/page`, { allowPrivate: true });
  assert.match(seenHeaders["user-agent"], /^site-builder\//);
  assert.equal(seenHeaders.cookie, undefined);
  assert.equal(seenHeaders.authorization, undefined);
});

test("follows redirects up to the limit and records each hop", async () => {
  const result = await fetchPage(`${base}/hop/2`, { allowPrivate: true });
  assert.equal(result.status, 200);
  assert.equal(result.redirects.length, 3);
  assert.equal(result.finalUrl, `${base}/page`);
});

test("stops after too many redirects", async () => {
  await assert.rejects(fetchPage(`${base}/hop/9`, { allowPrivate: true, maxRedirects: 5 }), /Too many redirects/);
});

test("cuts the body at the size limit and says so", async () => {
  const result = await fetchPage(`${base}/big`, { allowPrivate: true, maxBytes: 1000 });
  assert.equal(result.bytes, 1000);
  assert.equal(result.truncated, true);
});

test("gives up after the timeout", async () => {
  await assert.rejects(fetchPage(`${base}/slow`, { allowPrivate: true, timeoutMs: 300 }), /Timed out/);
});

test("decodes gzip", async () => {
  const result = await fetchPage(`${base}/gzip`, { allowPrivate: true });
  assert.match(result.body, /Comprimida/);
});

test("keeps error pages with their status", async () => {
  const result = await fetchPage(`${base}/nada`, { allowPrivate: true });
  assert.equal(result.status, 404);
});

test("hides cookie values", async () => {
  const result = await fetchPage(`${base}/cookie`, { allowPrivate: true });
  assert.equal(result.headers["set-cookie"], "sessao=<hidden>; tema=<hidden>");
  assert.deepEqual(cleanHeaders({ "Set-Cookie": "a=1" }), { "set-cookie": "a=<hidden>" });
});

test("without allowPrivate, the local test server is refused", async () => {
  await assert.rejects(fetchPage(`${base}/page`), /Private or local/);
});

test("probeTargets keeps the same host, drops the page itself and stops at the limit", () => {
  const targets = probeTargets("https://loja.example/inicio#topo", [
    "https://loja.example/inicio",
    "/sobre",
    "https://outro.example/blog",
    "mailto:oi@loja.example",
    "/contato#form",
    "/planos",
  ]);
  assert.equal(targets.length, PROBE_LIMIT);
  assert.deepEqual(targets, [
    "https://loja.example/sitemap.xml",
    "https://loja.example/sitemap-index.xml",
    "https://loja.example/robots.txt",
    "https://loja.example/rss.xml",
    "https://loja.example/sobre",
    "https://loja.example/contato",
  ]);
  assert.ok(!targets.some((url) => url.includes("outro.example")));
});

test("probeSite reads only the status, follows redirects inside the site and stops at other domains", async () => {
  probed.length = 0;
  const results = await probeSite(`${base}/page`, [`${base}/sobre`, `${base}/fora`], { allowPrivate: true });
  assert.deepEqual(results, [
    { path: "/sitemap.xml", status: 404 },
    { path: "/sitemap-index.xml", status: 200 },
    { path: "/robots.txt", status: 200 },
    { path: "/rss.xml", status: 404 },
    { path: "/sobre", status: 200 },
    { path: "/fora", status: 302 },
  ]);
  // Seis endereços, nenhum duas vezes, e nada fora do servidor local.
  assert.equal(probed.length, 6);
});

test("probeSite follows a redirect inside the site and reports where it ended", async () => {
  const results = await probeSite(`${base}/page`, [], { allowPrivate: true });
  assert.deepEqual(results.find((item) => item.path === "/feed"), { path: "/feed", status: 200, to: "/feed/" });
});

test("probeSite without allowPrivate refuses local addresses instead of calling them", async () => {
  probed.length = 0;
  const results = await probeSite(`${base}/page`, []);
  assert.ok(results.every((item) => item.status === null && /private/.test(item.error)));
  assert.equal(probed.length, 0);
});
