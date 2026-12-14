#!/usr/bin/env node
// Roda a skill sem interface (claude -p) num perfil de entrevista ou numa
// página de exemplo e confere o plano com tests/eval/compare.mjs. Cada rodada
// usa uma pasta nova fora do repositório.
//
//   node tests/eval/run.mjs profile <nome> [--round N] [--dest <pasta>] [--claude <caminho>]
//   node tests/eval/run.mjs page <nome> [--round N] [--dest <pasta>] [--claude <caminho>]
//
// Perfil: o pedido leva as respostas da entrevista (examples/profiles/<nome>/expected.json).
// Página: a pasta recebe só page.html e headers.json (sem o gabarito), e o
// pedido traz CNPJ, orçamento e experiência fixos, para a skill não perguntar.
//
// Usa o login do Claude Code deste computador (limites do plano, sem chave de
// API). Não faz parte do `npm test`.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { evaluate } from "./compare.mjs";
import { PAGES_DIR, REPO_ROOT } from "../helpers.mjs";

const PLUGIN_DIR = join(REPO_ROOT, "plugins", "site-builder");
const PROFILES_DIR = join(REPO_ROOT, "examples", "profiles");
const PAGE_ANSWERS =
  "Respostas: não tenho CNPJ; orçamento até R$ 50 por mês; nunca programei e nunca usei construtor com IA. Não precisa perguntar mais nada: monte o plano.";

function option(args, name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

function defaultClaude() {
  const local = join(homedir(), ".local", "bin", process.platform === "win32" ? "claude.exe" : "claude");
  return existsSync(local) ? local : "claude";
}

function latestPlan(folder) {
  const site = join(folder, ".site");
  if (!existsSync(site)) return null;
  const plans = readdirSync(site).filter((name) => /^\d{4}-\d\d-\d\d-plano(-\d+)?\.json$/.test(name)).sort();
  return plans.length ? join(site, plans[plans.length - 1]) : null;
}

function main() {
  const args = process.argv.slice(2);
  const [kind, name] = args;
  const source = kind === "profile" ? join(PROFILES_DIR, name ?? "") : join(PAGES_DIR, name ?? "");
  if (!["profile", "page"].includes(kind) || !name || !existsSync(join(source, "expected.json"))) {
    console.error("Uso: node tests/eval/run.mjs profile|page <nome> [--round N] [--dest <pasta>] [--claude <caminho>]");
    return 2;
  }
  const round = option(args, "--round", "1");
  const folder = join(option(args, "--dest", join(tmpdir(), "site-builder-eval")), `${kind}-${name}-${round}`);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });

  let prompt;
  let profile = null;
  if (kind === "profile") {
    profile = JSON.parse(readFileSync(join(source, "expected.json"), "utf8"));
    prompt = `/site-builder:site ${profile.prompt}`;
  } else {
    for (const file of ["page.html", "headers.json"]) copyFileSync(join(source, file), join(folder, file));
    prompt = `/site-builder:site page.html ${PAGE_ANSWERS}`;
  }

  const started = Date.now();
  // O pedido vem antes das opções: opções no estilo --allowedTools podem engolir o texto.
  const run = spawnSync(option(args, "--claude", defaultClaude()), ["-p", prompt, "--plugin-dir", PLUGIN_DIR, "--output-format", "json"], {
    cwd: folder,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 15 * 60 * 1000,
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  writeFileSync(`${folder}.claude.json`, run.stdout || run.stderr || String(run.error));

  let summary;
  try {
    const output = JSON.parse(run.stdout);
    summary = { turns: output.num_turns, isError: output.is_error, answer: output.result };
  } catch {
    summary = { isError: true, answer: (run.stderr || String(run.error)).slice(0, 500) };
  }
  console.log(`${kind} ${name} rodada ${round}: ${seconds}s, ${summary.turns ?? "?"} turnos${summary.isError ? ", ERRO" : ""}`);

  const planPath = latestPlan(folder);
  if (!planPath) {
    console.log("Nenhum plano salvo. Resposta:\n" + (summary.answer || "(vazia)"));
    return 1;
  }
  const referencePath = join(folder, ".site", "reference.json");
  const hasReference = existsSync(referencePath);
  const reference = kind === "page" && hasReference ? JSON.parse(readFileSync(referencePath, "utf8")) : null;
  const { problems, total } = evaluate(planPath, { profile, reference });
  if (kind === "page" && !hasReference) problems.push(".site/reference.json não foi gerado");
  for (const problem of problems) console.log(`  FALHA ${problem}`);
  console.log(`  custo fixo: R$ ${total.brl} + US$ ${total.usd} -> ${problems.length ? "ABAIXO DA META" : "PASSOU"}`);
  console.log(`  plano: ${planPath}`);
  return problems.length ? 1 : 0;
}

process.exitCode = main();
