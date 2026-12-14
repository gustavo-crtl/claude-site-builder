import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./helpers.mjs";
import { loadOptions, parseOptions, problemsOf, staleOptions } from "../plugins/site-builder/scripts/lib/options.mjs";
import { parseCheckArguments, report } from "../plugins/site-builder/scripts/check-dates.mjs";

const OPTIONS_DIR = join(REPO_ROOT, "plugins", "site-builder", "references", "options");
const CHECK = join(REPO_ROOT, "plugins", "site-builder", "scripts", "check-dates.mjs");
const entries = loadOptions(OPTIONS_DIR);

test("existem os 10 arquivos de área, numerados de 01 a 10", () => {
  const numbered = readdirSync(OPTIONS_DIR).filter((name) => /^(0[1-9]|10)-.+\.md$/.test(name));
  assert.equal(numbered.length, 10);
});

test("cada arquivo de área tem pelo menos uma opção", () => {
  const files = new Set(entries.map((entry) => entry.file));
  assert.equal(files.size, 10);
});

test("toda opção tem preço, fonte https e data de conferência", () => {
  const broken = entries.map((entry) => [entry.file, entry.name, problemsOf(entry)]).filter(([, , p]) => p.length);
  assert.deepEqual(broken, []);
});

test("toda opção tem os campos de explicação para iniciante", () => {
  for (const entry of entries.filter((item) => !item.file.includes("juridico"))) {
    for (const field of ["O que é", "Para quem", "Prós", "Contras", "Dificuldade"]) {
      assert.ok(entry.fields[field], `${entry.file} > ${entry.name}: sem ${field}`);
    }
    assert.match(entry.fields["Dificuldade"], /^(fácil|média|difícil)\.?$/, `${entry.name}: dificuldade fora da escala`);
  }
});

test("todo item jurídico aponta para fonte oficial do governo", () => {
  const legal = entries.filter((entry) => entry.file.includes("juridico"));
  assert.ok(legal.length >= 5);
  for (const entry of legal) assert.match(entry.fields["Fonte"], /^https:\/\/www\.(planalto\.gov|gov)\.br\//, entry.name);
});

test("problemsOf aponta preço, fonte e data faltando ou errados", () => {
  const [entry] = parseOptions("### X\n- **Fonte do preço:** http://exemplo.com\n- **Conferido em:** 14/12/2026\n", "04-pagamento.md");
  assert.deepEqual(problemsOf(entry), ["sem Preço", "Fonte do preço não é um link https", "Conferido em não é AAAA-MM-DD"]);
});

test("um título ## fecha a seção anterior", () => {
  const parsed = parseOptions("### A\n- **Preço:** grátis\n## Outra parte\n- **Preço:** R$ 1\n", "x.md");
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].fields["Preço"], "grátis");
});

test("staleOptions lista só o que passou de 90 dias, mais antigo primeiro", () => {
  const sample = parseOptions(
    "### Nova\n- **Conferido em:** 2026-12-14\n### Limite\n- **Conferido em:** 2026-09-15\n### Velha\n- **Conferido em:** 2026-09-14\n### Muito velha\n- **Conferido em:** 2025-01-01\n",
    "01-ideia.md",
  );
  const stale = staleOptions(sample, "2026-12-14");
  assert.deepEqual(stale.map((entry) => entry.name), ["Muito velha", "Velha"]);
  assert.equal(stale[1].age, 91);
});

test("report marca incompletas e vencidas; ok só cai com incompleta", () => {
  const sample = parseOptions("### Velha\n- **Preço:** grátis\n- **Fonte do preço:** https://a.com\n- **Conferido em:** 2026-01-01\n", "01-ideia.md");
  const result = report(sample, { today: "2026-12-14", days: 90 });
  assert.equal(result.ok, true);
  assert.match(result.lines[0], /^VENCIDA/);
  const broken = report(parseOptions("### Sem nada\n", "01-ideia.md"), { today: "2026-12-14", days: 90 });
  assert.equal(broken.ok, false);
  assert.match(broken.lines[0], /^INCOMPLETA/);
});

test("parseCheckArguments aceita --today e --days e recusa o resto", () => {
  assert.deepEqual(parseCheckArguments(["--today", "2027-06-01", "--days", "30"]), { today: "2027-06-01", days: 30 });
  assert.throws(() => parseCheckArguments(["--today", "ontem"]));
  assert.throws(() => parseCheckArguments(["--x"]));
});

test("check-dates pela linha de comando: hoje passa, daqui a um ano lista tudo como vencido", () => {
  const today = spawnSync(process.execPath, [CHECK, "--today", "2026-12-14"], { encoding: "utf8" });
  assert.equal(today.status, 0, today.stderr);
  assert.match(today.stdout, / 0 com mais de 90 dias; 0 incompletas\./);
  const later = spawnSync(process.execPath, [CHECK, "--today", "2027-12-14"], { encoding: "utf8" });
  assert.equal(later.status, 0);
  assert.equal((later.stdout.match(/^VENCIDA/gm) ?? []).length, entries.length);
  const bad = spawnSync(process.execPath, [CHECK, "--days"], { encoding: "utf8" });
  assert.equal(bad.status, 2);
});
