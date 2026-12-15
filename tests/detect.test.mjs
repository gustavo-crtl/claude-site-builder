// Detecções de SEO e contato que pedem mais de um dado (o probe, o JSON-LD, os
// <link> do <head>). O exemplo completo fica em examples/pages/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePage } from "../plugins/site-builder/scripts/lib/analyze.mjs";

const ids = (report, category) => report.detections[category].map((item) => item.id);
const evidenceOf = (report, category, id) => report.detections[category].find((item) => item.id === id)?.evidence.map((e) => e.text);

test("sitemap and RSS come from the probe when the page has no <link> for them", () => {
  const html = "<html><head><title>Loja</title></head><body><h1>Loja</h1></body></html>";
  const probe = [{ path: "/sitemap.xml", status: 404 }, { path: "/sitemap-index.xml", status: 200 }, { path: "/rss.xml", status: 200 }, { path: "/feed", status: 200 }];
  const report = analyzePage({ html, headers: { server: "cloudflare" }, url: "https://loja.example/", probe });
  assert.deepEqual(ids(report, "seo").filter((id) => id !== "og-image-missing").sort(), ["rss", "sitemap"]);
  assert.deepEqual(evidenceOf(report, "seo", "sitemap"), ["/sitemap-index.xml answered 200"]);
  // /feed respondendo 200 pode ser uma página HTML: sozinho, não conta como RSS.
  const onlyFeed = analyzePage({ html, url: "https://loja.example/", probe: [{ path: "/feed", status: 200 }] });
  assert.ok(!ids(onlyFeed, "seo").includes("rss"));
});

test("JSON-LD types are read from @graph and lists, and broken JSON is ignored", () => {
  const html = `<html><head>
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Person"},{"@type":["WebSite","Thing"]}]}</script>
    <script type="application/ld+json">{ not json </script>
  </head><body></body></html>`;
  const report = analyzePage({ html, url: "https://x.example/" });
  assert.deepEqual(evidenceOf(report, "seo", "structured-data"), ["Person, WebSite, Thing"]);
});

test("a contact form turns off the contact-links detection", () => {
  const links = '<a href="mailto:oi@x.example">e-mail</a><a href="https://wa.me/5500000000000?text=oi">WhatsApp</a>';
  const withoutForm = analyzePage({ html: `<html><body>${links}</body></html>`, url: "https://x.example/" });
  assert.deepEqual(evidenceOf(withoutForm, "sections", "contact-links"), ["mailto:oi@x.example", "https://wa.me/5500000000000"]);
  const withForm = analyzePage({ html: `<html><body>${links}<form action="/c"><input type="email"></form></body></html>`, url: "https://x.example/" });
  assert.ok(!ids(withForm, "sections").includes("contact-links"));
});

test("new security and cache headers are kept in the report", () => {
  const headers = { "cf-cache-status": "HIT", "permissions-policy": "camera=()", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "report-to": "{...}" };
  const report = analyzePage({ html: "<html></html>", headers, url: "https://x.example/" });
  assert.deepEqual(Object.keys(report.headers).sort(), ["cf-cache-status", "permissions-policy", "referrer-policy", "x-content-type-options"]);
  assert.ok(ids(report, "hosting").includes("cloudflare-cache"));
});

const claims = (report) => report.deductions.map((item) => item.claim);

test("static generator + Vercel or Netlify deduces their product; without a generator there is no deduction", () => {
  const html = '<html><head><meta name="generator" content="Hugo 0.140"></head><body></body></html>';
  assert.deepEqual(claims(analyzePage({ html, headers: { "x-vercel-id": "gru1::abc" }, url: "https://x.example/" })), ["Provavelmente publicado na Vercel como site estático"]);
  assert.deepEqual(claims(analyzePage({ html, headers: { "x-nf-request-id": "01ABC" }, url: "https://x.example/" })), ["Provavelmente publicado na Netlify como site estático"]);
  const nextOnVercel = analyzePage({ html: '<html><script src="/_next/static/a.js"></script></html>', headers: { "x-vercel-id": "gru1::abc" }, url: "https://x.example/" });
  assert.deepEqual(claims(nextOnVercel), []);
});

test("Markdown posts need generator, RSS and blog together", () => {
  const head = '<meta name="generator" content="Eleventy v3"><link rel="alternate" type="application/rss+xml" href="/feed.xml">';
  const withBlog = analyzePage({ html: `<html><head>${head}</head><body><a href="/blog/">Blog</a></body></html>`, url: "https://x.example/" });
  assert.ok(claims(withBlog).includes("Posts escritos em Markdown dentro do projeto"));
  const withoutBlog = analyzePage({ html: `<html><head>${head}</head><body></body></html>`, url: "https://x.example/" });
  assert.ok(!claims(withoutBlog).includes("Posts escritos em Markdown dentro do projeto"));
});

test("own-domain e-mail ignores www and subdomains, but not other domains", () => {
  const page = (mail) => `<html><body><a href="mailto:${mail}">e-mail</a></body></html>`;
  const own = "E-mail no domínio do próprio site; o serviço de e-mail não é visível de fora";
  assert.ok(claims(analyzePage({ html: page("oi@loja.example"), url: "https://www.loja.example/" })).includes(own));
  assert.ok(claims(analyzePage({ html: page("oi@mail.loja.example"), url: "https://loja.example/" })).includes(own));
  assert.ok(!claims(analyzePage({ html: page("loja@gmail.com"), url: "https://loja.example/" })).includes(own));
  assert.ok(!claims(analyzePage({ html: page("oi@outraloja.example"), url: "https://loja.example/" })).includes(own));
});
