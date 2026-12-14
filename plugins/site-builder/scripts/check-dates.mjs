#!/usr/bin/env node
// Lista as opções com preço conferido há mais de 90 dias e as que estão sem fonte ou data.
// Uso: node check-dates.mjs [--today AAAA-MM-DD] [--days 90]
// Sai com 1 se alguma opção estiver incompleta; opções vencidas só aparecem na lista.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_AGE_DAYS, loadOptions, problemsOf, staleOptions } from "./lib/options.mjs";

const OPTIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "references", "options");

export function parseCheckArguments(argv) {
  const options = { today: new Date().toISOString().slice(0, 10), days: MAX_AGE_DAYS };
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i + 1];
    if (argv[i] === "--today" && /^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) options.today = value;
    else if (argv[i] === "--days" && /^\d+$/.test(value ?? "")) options.days = Number(value);
    else throw new Error(`argumento inválido: ${argv[i]}`);
    i += 1;
  }
  return options;
}

export function report(entries, { today, days }) {
  const lines = [];
  const broken = entries.map((entry) => ({ entry, problems: problemsOf(entry) })).filter((item) => item.problems.length);
  for (const { entry, problems } of broken) lines.push(`INCOMPLETA  ${entry.file} > ${entry.name}: ${problems.join(", ")}`);
  const stale = staleOptions(entries, today, days);
  for (const entry of stale) {
    lines.push(`VENCIDA     ${entry.file} > ${entry.name}: conferida em ${entry.fields["Conferido em"]} (${entry.age} dias)`);
  }
  lines.push(`${entries.length} opções; ${stale.length} com mais de ${days} dias; ${broken.length} incompletas.`);
  return { lines, ok: broken.length === 0 };
}

function main() {
  let settings;
  try {
    settings = parseCheckArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\nUso: node check-dates.mjs [--today AAAA-MM-DD] [--days 90]`);
    process.exit(2);
  }
  const { lines, ok } = report(loadOptions(OPTIONS_DIR), settings);
  console.log(lines.join("\n"));
  process.exit(ok ? 0 : 1);
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
