// Cada página de exemplo tem um gabarito: o conjunto exato do que deve ser
// detectado em cada categoria. Exato quer dizer que um detector a mais também falha.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePage } from "../plugins/site-builder/scripts/lib/analyze.mjs";
import { CATEGORIES } from "../plugins/site-builder/scripts/lib/detect.mjs";
import { examplePages } from "./helpers.mjs";

const pages = examplePages();

test("there are at least 7 example pages", () => {
  assert.ok(pages.length >= 7, `found ${pages.length}`);
});

test("astro-cloudflare-bilingue: the evidence names languages, JSON-LD types and the kept headers", () => {
  const example = pages.find((page) => page.name === "astro-cloudflare-bilingue");
  const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
  const evidence = (id) => report.detections.seo.find((item) => item.id === id).evidence[0].text;
  assert.equal(evidence("languages"), "pt-BR, en, x-default");
  assert.equal(evidence("structured-data"), "Organization, WebSite");
  assert.equal(report.headers["cf-cache-status"], "HIT");
  assert.equal(report.headers["x-content-type-options"], "nosniff");
  assert.equal(report.headers["referrer-policy"], "strict-origin-when-cross-origin");
  // O link do WhatsApp vira prova sem o texto pronto da mensagem.
  const contact = report.detections.sections.find((item) => item.id === "contact-links").evidence.map((item) => item.text);
  assert.deepEqual(contact, ["mailto:ola@oficinalume.example", "https://wa.me/5500000000000"]);
});

for (const example of pages) {
  test(`${example.name}: detections match the answer key`, () => {
    const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
    for (const category of CATEGORIES) {
      const got = report.detections[category].map((item) => item.id).sort();
      const want = [...(example.expected.detections[category] || [])].sort();
      assert.deepEqual(got, want, `${example.name} / ${category}`);
    }
  });

  test(`${example.name}: deductions match the answer key`, () => {
    const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
    // Sem a chave no gabarito, a página não deve gerar dedução nenhuma.
    assert.deepEqual(report.deductions.map((item) => item.claim), example.expected.deductions || []);
    for (const item of report.deductions) assert.ok(item.because, `${item.claim} without because`);
  });

  test(`${example.name}: every detection has evidence`, () => {
    const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
    for (const category of CATEGORIES) {
      for (const item of report.detections[category]) {
        assert.ok(item.evidence.length > 0, `${item.id} without evidence`);
        for (const evidence of item.evidence) {
          assert.ok(evidence.text && evidence.text.length <= 130, `${item.id}: evidence too long or empty`);
        }
      }
    }
  });

  test(`${example.name}: warnings match the answer key`, () => {
    const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
    const wanted = example.expected.warnings || [];
    for (const fragment of wanted) {
      assert.ok(report.warnings.some((warning) => warning.includes(fragment)), `missing warning "${fragment}"`);
    }
    if (!wanted.length) assert.deepEqual(report.warnings, [], `${example.name}: unexpected warnings`);
  });
}

test("cookie values never reach the report", () => {
  const example = pages.find((page) => page.headers["set-cookie"]);
  assert.ok(example, "one example sends a cookie");
  const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
  assert.ok(!JSON.stringify(report).includes("SHOULD-NOT-APPEAR"));
});

test("the report does not keep the whole HTML", () => {
  for (const example of pages) {
    const report = analyzePage({ html: example.html, headers: example.headers, url: example.expected.url });
    assert.ok(!JSON.stringify(report).includes("<body"), example.name);
  }
});
