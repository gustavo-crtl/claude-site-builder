#!/usr/bin/env node
// Confere o plano que a skill salvou (.site/AAAA-MM-DD-plano.json) contra os
// arquivos de opções e, quando houver, contra o gabarito de um perfil.
//
// Sempre (qualquer plano):
//   - toda opção citada existe no arquivo da área, com o nome igual ao título;
//   - todo número do preço e toda mensalidade aparecem no Preço da opção;
//   - checkedAt e source são os da opção;
//   - as áreas de 1 a 9 estão todas em stack ou em skipped;
//   - os itens jurídicos existem em 10-juridico.md e os termos são ids do dev-explained;
//   - o .md com o mesmo nome existe e tem o rodapé.
// Com gabarito de perfil: escolhas dentro das aceitas, custo dentro do teto e
// itens jurídicos obrigatórios presentes (e os não esperados, ausentes).
// Com relatório de site de referência: reference.seen igual às detecções.
//
//   node tests/eval/compare.mjs <plano.json> [--profile <expected.json>] [--reference <reference.json>]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadOptions } from "../../plugins/site-builder/scripts/lib/options.mjs";
import { REPO_ROOT } from "../helpers.mjs";

export const OPTIONS_DIR = join(REPO_ROOT, "plugins", "site-builder", "references", "options");
export const AREAS = {
  ideia: "01-ideia.md",
  "onde-construir": "02-onde-construir.md",
  "banco-e-login": "03-banco-e-login.md",
  pagamento: "04-pagamento.md",
  automacao: "05-automacao.md",
  "visual-e-landing": "06-visual-e-landing.md",
  hospedagem: "07-hospedagem.md",
  "dominio-e-email": "08-dominio-e-email.md",
  analytics: "09-analytics.md",
};
export const TERM_IDS = new Set([
  "front-end", "back-end", "api", "endpoint", "database", "crud", "authentication", "rls", "env-vars", "middleware",
  "rate-limit", "cache", "webhook", "git", "branch", "deploy", "staging", "migration", "rollback", "logs",
]);
export const FOOTER = "Não substitui um advogado nem um contador";

/** Números de um texto em português: "1.000" → 1000, "0,99%" → 0.99, "US$ 11,81" → 11.81. */
export function numbersIn(text) {
  return (String(text).match(/\d+(?:[.,]\d+)*/g) || []).map((raw) => {
    const noThousands = raw.replace(/\.(?=\d{3}(?:\D|$))/g, "");
    return Number(noThousands.replace(",", "."));
  });
}

function optionIndex(entries) {
  const index = new Map();
  for (const entry of entries) index.set(`${entry.file}|${entry.name}`, entry);
  return index;
}

/** Problemas de uma escolha da stack em relação ao arquivo de opções. */
export function stackProblems(item, index) {
  const file = AREAS[item.area];
  if (!file) return [`área desconhecida: ${item.area}`];
  const option = index.get(`${file}|${item.option}`);
  if (!option) return [`${item.area}: "${item.option}" não existe em ${file}`];
  const problems = [];
  const allowed = new Set(numbersIn(option.fields["Preço"]));
  const invented = numbersIn(item.price ?? "").filter((value) => !allowed.has(value));
  if (!item.price) problems.push(`${item.option}: sem preço`);
  if (invented.length) problems.push(`${item.option}: número fora do Preço (${invented.join(", ")})`);
  for (const currency of ["brl", "usd"]) {
    const value = item.monthly?.[currency];
    if (typeof value !== "number") problems.push(`${item.option}: monthly.${currency} não é número`);
    else if (value !== 0 && !allowed.has(value)) problems.push(`${item.option}: monthly.${currency} ${value} não está no Preço`);
  }
  if (item.checkedAt !== option.fields["Conferido em"]) problems.push(`${item.option}: checkedAt ${item.checkedAt} ≠ ${option.fields["Conferido em"]}`);
  if (item.source !== option.fields["Fonte do preço"]) problems.push(`${item.option}: source diferente da Fonte do preço`);
  // A alternativa pode vir de outra área: para quem já usa WordPress, a troca do
  // Framer (visual) é a Hostinger (hospedagem). Basta existir em algum arquivo.
  const allNames = new Set([...index.values()].map((entry) => entry.name));
  for (const alternative of item.alternatives || []) {
    if (!allNames.has(alternative.option)) problems.push(`${item.option}: alternativa "${alternative.option}" não existe nos arquivos de opções`);
  }
  return problems;
}

/** Conferência que vale para qualquer plano. */
export function checkPlan(plan, entries, markdown = null) {
  const index = optionIndex(entries);
  const legalNames = new Set(entries.filter((entry) => entry.file.includes("juridico")).map((entry) => entry.name));
  const problems = [];
  for (const item of plan.stack || []) problems.push(...stackProblems(item, index));
  const covered = new Set([...(plan.stack || []), ...(plan.skipped || [])].map((item) => item.area));
  const missingAreas = Object.keys(AREAS).filter((area) => !covered.has(area));
  if (missingAreas.length) problems.push(`áreas fora do plano: ${missingAreas.join(", ")}`);
  for (const item of plan.skipped || []) {
    if (!AREAS[item.area]) problems.push(`área desconhecida em skipped: ${item.area}`);
    if ((plan.stack || []).some((chosen) => chosen.area === item.area)) problems.push(`${item.area}: está em stack e em skipped`);
  }
  for (const name of plan.legal || []) if (!legalNames.has(name)) problems.push(`item jurídico inexistente: ${name}`);
  for (const id of plan.terms || []) if (!TERM_IDS.has(id)) problems.push(`termo fora do dev-explained: ${id}`);
  if (markdown === null) problems.push("plano .md não encontrado");
  else if (!markdown.includes(FOOTER)) problems.push("plano .md sem o rodapé");
  return problems;
}

export function monthlyTotal(plan) {
  const total = { brl: 0, usd: 0 };
  for (const item of plan.stack || []) {
    total.brl += item.monthly?.brl || 0;
    total.usd += item.monthly?.usd || 0;
  }
  return total;
}

/** Conferência contra o gabarito de um perfil de entrevista. */
export function checkProfile(plan, expected) {
  const problems = [];
  for (const [area, rule] of Object.entries(expected.areas || {})) {
    const chosen = (plan.stack || []).filter((item) => item.area === area);
    if (!chosen.length && !rule.skipOk) problems.push(`${area}: deveria ter uma escolha`);
    for (const item of chosen) {
      if (!rule.options.includes(item.option)) problems.push(`${area}: "${item.option}" fora das aceitas (${rule.options.join(", ") || "nenhuma"})`);
    }
  }
  const total = monthlyTotal(plan);
  if (total.brl > expected.ceiling.brl) problems.push(`custo R$ ${total.brl} acima do teto R$ ${expected.ceiling.brl}`);
  if (total.usd > expected.ceiling.usd) problems.push(`custo US$ ${total.usd} acima do teto US$ ${expected.ceiling.usd}`);
  const legal = new Set(plan.legal || []);
  for (const name of expected.legalRequired || []) if (!legal.has(name)) problems.push(`falta item jurídico: ${name}`);
  for (const name of expected.legalNotExpected || []) if (legal.has(name)) problems.push(`item jurídico que não se aplica: ${name}`);
  if (expected.siteType && plan.siteType !== expected.siteType) problems.push(`siteType ${plan.siteType} ≠ ${expected.siteType}`);
  return problems;
}

/** No modo site de referência, reference.seen tem de ser igual às detecções do relatório. */
export function checkReference(plan, report) {
  const detected = new Set(Object.values(report.detections || {}).flat().map((item) => item.id));
  const seen = new Set(plan.reference?.seen || []);
  const problems = [];
  if (plan.mode !== "reference") problems.push(`mode ${plan.mode} ≠ reference`);
  for (const id of detected) if (!seen.has(id)) problems.push(`detecção omitida: ${id}`);
  for (const id of seen) if (!detected.has(id)) problems.push(`detecção inventada: ${id}`);
  return problems;
}

export function markdownFor(planPath) {
  const path = planPath.replace(/\.json$/, ".md");
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

export function evaluate(planPath, { profile = null, reference = null } = {}) {
  const plan = JSON.parse(readFileSync(planPath, "utf8"));
  const entries = loadOptions(OPTIONS_DIR);
  const problems = checkPlan(plan, entries, markdownFor(planPath));
  if (profile) problems.push(...checkProfile(plan, profile));
  if (reference) problems.push(...checkReference(plan, reference));
  return { plan, problems, total: monthlyTotal(plan) };
}

function option(args, name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

function main() {
  const args = process.argv.slice(2);
  const planPath = args[0];
  if (!planPath || planPath.startsWith("--")) {
    console.error("Uso: node tests/eval/compare.mjs <plano.json> [--profile <expected.json>] [--reference <reference.json>]");
    return 2;
  }
  const read = (path) => (path ? JSON.parse(readFileSync(path, "utf8")) : null);
  const { problems, total } = evaluate(planPath, { profile: read(option(args, "--profile")), reference: read(option(args, "--reference")) });
  for (const problem of problems) console.log(`FALHA ${problem}`);
  console.log(`Custo fixo por mês: R$ ${total.brl} + US$ ${total.usd}`);
  console.log(problems.length ? `ABAIXO DA META (${problems.length} problemas)` : "PASSOU");
  return problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  process.exitCode = main();
}
