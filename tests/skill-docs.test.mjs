// As duas versões da skill (plugin e chat) precisam seguir a mesma ordem quando
// o fetch falha e dizer o que a leitura rápida deixa de fora.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOOL_VERSION } from "../plugins/site-builder/scripts/lib/analyze.mjs";
import { DEFAULTS } from "../plugins/site-builder/scripts/lib/fetch-page.mjs";
import { REPO_ROOT } from "./helpers.mjs";

const read = (...parts) => readFileSync(join(REPO_ROOT, ...parts), "utf8");
const SKILLS = {
  plugin: ["plugins", "site-builder", "skills", "site", "SKILL.md"],
  chat: ["chat-skill", "SKILL.md"],
};

for (const [name, path] of Object.entries(SKILLS)) {
  // Espaços normalizados: o SKILL.md do chat quebra as linhas.
  const text = read(...path).replace(/\s+/g, " ");
  const start = text.indexOf("**Se o `fetch` falhar**");
  const fallback = text.slice(start, text.indexOf("responda em 3 partes", start));

  test(`${name}: fetch, then browser, then page reader, then asking for the .html`, () => {
    const steps = [text.indexOf("site.mjs"), start, ...["1. **Navegador**", "2. **Leitor de páginas**", "3. **Nenhum dos dois:**"].map((step) => text.indexOf(step))];
    assert.ok(steps.every((position) => position >= 0), `missing step: ${steps}`);
    assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  });

  test(`${name}: the quick read says what is missing and offers the .html`, () => {
    assert.ok(fallback.includes("o que fica de fora: hospedagem, idiomas, sitemap, dados estruturados, imagem de compartilhamento e as deduções que dependem deles"));
    assert.ok(fallback.includes("Diga que o script não rodou"));
    assert.ok(fallback.includes('"Página da Web, somente HTML"'));
    assert.ok(fallback.includes("hospedagem costuma continuar de fora"));
    assert.ok(fallback.includes("Não reconstrua o HTML"));
  });
}

test("budget and experience are asked, never assumed from the session", () => {
  for (const path of Object.values(SKILLS)) {
    const text = read(...path).replace(/\s+/g, " ");
    assert.ok(text.includes("o padrão só vale quando a pessoa não souber ou não quiser responder"), path.join("/"));
    assert.ok(text.includes("não prova experiência nem que a pessoa já paga o Claude"), path.join("/"));
  }
  assert.ok(read("plugins", "site-builder", "references", "interview.md").includes("O preço do Claude conta no orçamento"));
});

test("the version is the same everywhere", () => {
  assert.equal(JSON.parse(read("package.json")).version, TOOL_VERSION);
  assert.equal(JSON.parse(read("plugins", "site-builder", ".claude-plugin", "plugin.json")).version, TOOL_VERSION);
  assert.ok(DEFAULTS.userAgent.startsWith(`site-builder/${TOOL_VERSION.replace(/\.\d+$/, "")} `));
  assert.ok(read("README.md").includes(`- **${TOOL_VERSION} (`));
});
