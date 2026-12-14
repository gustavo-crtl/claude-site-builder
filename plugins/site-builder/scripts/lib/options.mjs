// Lê os arquivos de opções (references/options) e confere preço, fonte e data.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const MAX_AGE_DAYS = 90;

const FIELD = /^- \*\*(.+?):\*\*\s*(.*)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Cada seção "### Nome" vira { file, name, fields } com os campos "- **Campo:** valor". */
export function parseOptions(text, file = "") {
  const entries = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("### ")) {
      current = { file, name: line.slice(4).trim(), fields: {} };
      entries.push(current);
      continue;
    }
    if (line.startsWith("#")) {
      current = null; // um título de nível maior fecha a seção
      continue;
    }
    const match = current && line.match(FIELD);
    if (match) current.fields[match[1].trim()] = match[2].trim();
  }
  return entries;
}

/** Todas as opções dos arquivos numerados (01- a 10-). */
export function loadOptions(dir) {
  return readdirSync(dir)
    .filter((name) => /^\d{2}-.+\.md$/.test(name) && !name.startsWith("00-"))
    .sort()
    .flatMap((name) => parseOptions(readFileSync(join(dir, name), "utf8"), name));
}

function isLegalFile(file) {
  return file.includes("juridico");
}

/** Problemas de uma opção: campo faltando, fonte sem https ou data inválida. */
export function problemsOf(entry) {
  const problems = [];
  const fields = entry.fields;
  const sourceField = isLegalFile(entry.file) ? "Fonte" : "Fonte do preço";
  if (!isLegalFile(entry.file) && !fields["Preço"]) problems.push("sem Preço");
  const source = fields[sourceField];
  if (!source) problems.push(`sem ${sourceField}`);
  else if (!/^https:\/\/\S+$/.test(source)) problems.push(`${sourceField} não é um link https`);
  const checked = fields["Conferido em"];
  if (!checked) problems.push("sem Conferido em");
  else if (!DATE.test(checked) || Number.isNaN(Date.parse(checked))) problems.push("Conferido em não é AAAA-MM-DD");
  return problems;
}

/** Dias entre a conferência e hoje (datas em UTC, para não variar com o fuso). */
export function ageInDays(checked, today) {
  return Math.floor((Date.parse(today) - Date.parse(checked)) / 86_400_000);
}

/** Opções conferidas há mais de maxDays dias, mais antigas primeiro. */
export function staleOptions(entries, today, maxDays = MAX_AGE_DAYS) {
  return entries
    .filter((entry) => DATE.test(entry.fields["Conferido em"] ?? ""))
    .map((entry) => ({ ...entry, age: ageInDays(entry.fields["Conferido em"], today) }))
    .filter((entry) => entry.age > maxDays)
    .sort((a, b) => b.age - a.age);
}
