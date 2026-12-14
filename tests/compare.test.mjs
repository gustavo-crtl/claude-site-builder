import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadOptions } from "../plugins/site-builder/scripts/lib/options.mjs";
import { AREAS, FOOTER, OPTIONS_DIR, checkPlan, checkProfile, checkReference, evaluate, numbersIn } from "./eval/compare.mjs";

const entries = loadOptions(OPTIONS_DIR);
const find = (file, name) => entries.find((entry) => entry.file === file && entry.name === name);

function pick(area, name, monthly = { brl: 0, usd: 0 }, price) {
  const option = find(AREAS[area], name);
  return {
    area,
    option: name,
    why: "teste",
    price: price ?? option.fields["Preço"],
    monthly,
    checkedAt: option.fields["Conferido em"],
    source: option.fields["Fonte do preço"],
    alternatives: [],
  };
}

/** Plano válido para o perfil da confeitaria. */
function goodPlan() {
  return {
    tool: "site-builder",
    mode: "interview",
    siteType: "loja",
    stack: [
      pick("ideia", "Tally"),
      pick("onde-construir", "Lovable", { brl: 0, usd: 0 }, "Free com 5 créditos por dia (até 30 por mês)"),
      pick("pagamento", "Mercado Pago (Checkout Pro)", { brl: 0, usd: 0 }, "Pix 0,99% (recebe na hora); boleto R$ 3,99; sem mensalidade"),
      pick("dominio-e-email", "Registro.br (.com.br)", { brl: 0, usd: 0 }, "R$ 40,00 por ano"),
      pick("dominio-e-email", "Cloudflare Email Routing"),
      pick("analytics", "Cloudflare Web Analytics"),
    ],
    skipped: ["banco-e-login", "automacao", "visual-e-landing", "hospedagem"].map((area) => ({ area, why: "teste" })),
    legal: ["Política de privacidade", "Canal para pedidos do titular", "Identificação do vendedor", "Atendimento e resumo do contrato", "Direito de arrependimento (7 dias)"],
    terms: ["deploy", "webhook"],
    reference: null,
  };
}

const profile = JSON.parse(readFileSync(new URL("../examples/profiles/confeitaria-pix/expected.json", import.meta.url), "utf8"));

test("numbersIn lê números em português", () => {
  assert.deepEqual(numbersIn("Free com 1.000 créditos; Core a US$ 9"), [1000, 9]);
  assert.deepEqual(numbersIn("Pix 0,99%; boleto R$ 3,99; 12x 17,28%"), [0.99, 3.99, 12, 17.28]);
  assert.deepEqual(numbersIn("R$ 287,52 e US$ 11,81"), [287.52, 11.81]);
});

test("um plano certo passa na conferência geral e no perfil", () => {
  assert.deepEqual(checkPlan(goodPlan(), entries, `# Plano\n${FOOTER}.`), []);
  assert.deepEqual(checkProfile(goodPlan(), profile), []);
});

test("preço inventado, mensalidade fora do Preço e data errada são apontados", () => {
  const plan = goodPlan();
  plan.stack[2].price = "Pix 0,79%";
  plan.stack[1].monthly = { brl: 0, usd: 22 };
  plan.stack[3].checkedAt = "2026-01-01";
  const problems = checkPlan(plan, entries, FOOTER).join("\n");
  assert.match(problems, /número fora do Preço \(0\.79\)/);
  assert.match(problems, /monthly\.usd 22 não está no Preço/);
  assert.match(problems, /checkedAt 2026-01-01/);
});

test("opção, alternativa, item jurídico e termo inexistentes são apontados", () => {
  const plan = goodPlan();
  plan.stack[2].option = "PagSeguro";
  plan.stack[0].alternatives = [{ option: "Google Forms", why: "x" }];
  plan.legal.push("Termos de uso");
  plan.terms.push("docker");
  const problems = checkPlan(plan, entries, FOOTER).join("\n");
  assert.match(problems, /"PagSeguro" não existe/);
  assert.match(problems, /alternativa "Google Forms"/);
  assert.match(problems, /item jurídico inexistente: Termos de uso/);
  assert.match(problems, /termo fora do dev-explained: docker/);
});

test("alternativa de outra área vale se existir nos arquivos", () => {
  const plan = goodPlan();
  plan.stack[1].alternatives = [{ option: "Hostinger (WordPress)", why: "já usa WordPress" }];
  assert.deepEqual(checkPlan(plan, entries, FOOTER), []);
});

test("área esquecida, área repetida e .md sem rodapé são apontados", () => {
  const plan = goodPlan();
  plan.skipped = plan.skipped.filter((item) => item.area !== "hospedagem");
  plan.skipped.push({ area: "pagamento", why: "x" });
  const problems = checkPlan(plan, entries, "# Plano sem rodapé").join("\n");
  assert.match(problems, /áreas fora do plano: hospedagem/);
  assert.match(problems, /pagamento: está em stack e em skipped/);
  assert.match(problems, /sem o rodapé/);
  assert.match(checkPlan(goodPlan(), entries, null).join("\n"), /\.md não encontrado/);
});

test("o perfil aponta escolha fora das aceitas, custo acima do teto e jurídico errado", () => {
  const plan = goodPlan();
  plan.stack[1] = pick("onde-construir", "Lovable", { brl: 0, usd: 25 }, "Pro a US$ 25 por mês");
  plan.stack[2] = pick("pagamento", "Hotmart", { brl: 0, usd: 0 }, "9,9% + R$ 2,49 por venda aprovada");
  plan.legal = ["Política de privacidade"];
  const problems = checkProfile(plan, profile).join("\n");
  assert.match(problems, /"Hotmart" fora das aceitas/);
  assert.match(problems, /US\$ 25 acima do teto US\$ 10/);
  assert.match(problems, /falta item jurídico: Direito de arrependimento/);
  const skippedPayment = goodPlan();
  skippedPayment.stack = skippedPayment.stack.filter((item) => item.area !== "pagamento");
  assert.match(checkProfile(skippedPayment, profile).join("\n"), /pagamento: deveria ter uma escolha/);
});

test("no site de referência, seen tem de bater com as detecções", () => {
  const report = { detections: { framework: [{ id: "framer" }], hosting: [{ id: "framer" }], sections: [{ id: "faq" }] } };
  assert.deepEqual(checkReference({ mode: "reference", reference: { seen: ["framer", "faq"] } }, report), []);
  const problems = checkReference({ mode: "interview", reference: { seen: ["framer", "stripe"] } }, report).join("\n");
  assert.match(problems, /mode interview/);
  assert.match(problems, /detecção omitida: faq/);
  assert.match(problems, /detecção inventada: stripe/);
});

test("evaluate lê o .json e o .md de uma pasta", () => {
  const folder = mkdtempSync(join(tmpdir(), "site-plan-"));
  writeFileSync(join(folder, "2026-12-14-plano.json"), JSON.stringify(goodPlan()));
  writeFileSync(join(folder, "2026-12-14-plano.md"), `# Plano\n\n${FOOTER}.`);
  const result = evaluate(join(folder, "2026-12-14-plano.json"), { profile });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.total, { brl: 0, usd: 0 });
});

test("todo perfil de avaliação usa nomes que existem nos arquivos de opções", async () => {
  const { readdirSync } = await import("node:fs");
  const dir = new URL("../examples/profiles/", import.meta.url);
  const legalNames = new Set(entries.filter((entry) => entry.file.includes("juridico")).map((entry) => entry.name));
  const profiles = readdirSync(dir);
  assert.equal(profiles.length, 5);
  for (const name of profiles) {
    const expected = JSON.parse(readFileSync(new URL(`${name}/expected.json`, dir), "utf8"));
    assert.ok(expected.prompt.length > 50, name);
    for (const [area, rule] of Object.entries(expected.areas)) {
      assert.ok(AREAS[area], `${name}: área ${area}`);
      for (const option of rule.options) assert.ok(find(AREAS[area], option), `${name}: ${area} > ${option}`);
    }
    for (const item of [...expected.legalRequired, ...expected.legalNotExpected]) assert.ok(legalNames.has(item), `${name}: ${item}`);
  }
});
