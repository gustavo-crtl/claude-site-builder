// A skill do chat é enviada como ZIP no Claude (Plugins > Adicionar > Enviar
// plugin). Estes testes mantêm o ZIP válido e o SKILL.md dentro dos limites do
// formulário de envio (nome até 64 caracteres, descrição até 200).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { buildChatSkill, chatSkillFiles, crc32 } from "../scripts/build-chat-skill.mjs";
import { REPO_ROOT } from "./helpers.mjs";

/** Lê o diretório central: [{ name, data }]. */
function readZip(zip) {
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const count = zip.readUInt16LE(end + 10);
  let position = zip.readUInt32LE(end + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    assert.equal(zip.readUInt32LE(position), 0x02014b50);
    const compressedSize = zip.readUInt32LE(position + 20);
    const nameLength = zip.readUInt16LE(position + 28);
    const localOffset = zip.readUInt32LE(position + 42);
    const name = zip.toString("utf8", position + 46, position + 46 + nameLength);
    const localNameLength = zip.readUInt16LE(localOffset + 26);
    const start = localOffset + 30 + localNameLength;
    const data = inflateRawSync(zip.subarray(start, start + compressedSize));
    assert.equal(crc32(data), zip.readUInt32LE(position + 16), name);
    entries.push({ name, data });
    position += 46 + nameLength;
  }
  return entries;
}

test("crc32 bate com o valor padrão de conferência", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
});

test("o ZIP tem uma pasta site-builder com a skill, as referências e o script", () => {
  const entries = readZip(buildChatSkill());
  const names = entries.map((entry) => entry.name);
  assert.equal(names.length, chatSkillFiles().length);
  assert.ok(names.every((name) => name.startsWith("site-builder/")));
  for (const required of [
    "site-builder/SKILL.md",
    "site-builder/LICENSE",
    "site-builder/scripts/site.mjs",
    "site-builder/references/interview.md",
    "site-builder/references/options/04-pagamento.md",
    "site-builder/references/options/10-juridico.md",
  ]) {
    assert.ok(names.includes(required), required);
  }
  // Nada de exemplos, testes, planos salvos nem arquivos .env.
  assert.ok(!names.some((name) => /examples\/|tests\/|\.site\/|\.env/.test(name)));
  const skill = entries.find((entry) => entry.name === "site-builder/SKILL.md").data.toString("utf8");
  assert.ok(!skill.includes("\r\n"));
});

test("o SKILL.md do chat cabe no formulário e só cita arquivos que estão no ZIP", () => {
  const text = readFileSync(join(REPO_ROOT, "chat-skill", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)[1];
  const name = front.match(/^name: (.+)$/m)[1].trim();
  const description = front.match(/^description: (.+)$/m)[1].trim();
  assert.match(name, /^[a-z0-9-]{1,64}$/);
  assert.ok(description.length <= 200, `a descrição tem ${description.length} caracteres`);
  // A descrição decide se o Claude ativa a skill: sem citar o link, ele criou o
  // site por conta própria (teste no chat em 2026-12-21).
  assert.match(description, /link/);
  assert.match(description, /site igual a este/);
  // ": " no meio do valor sem aspas não é YAML válido.
  assert.ok(!description.includes(": "));
  const names = chatSkillFiles().map(([archive]) => archive);
  for (const [, path] of text.matchAll(/`((?:references|scripts)\/[\w./-]+\.(?:md|mjs))`/g)) {
    assert.ok(names.includes(`site-builder/${path}`), path);
  }
  // O chat não tem a variável do plugin.
  assert.ok(!text.includes("CLAUDE_PLUGIN_ROOT"));
});

test("o SKILL.md do chat diz como levar o plano para a aba Code", () => {
  const text = readFileSync(join(REPO_ROOT, "chat-skill", "SKILL.md"), "utf8");
  // Quem começa no chat precisa saber o próximo passo, na resposta e no arquivo.
  assert.match(text, /## 5\. Do plano ao site/);
  assert.match(text, /aba \*\*Code\*\*/);
  assert.match(text, /resposta do chat/);
  assert.match(text, /refaça o plano com o Claude Code/);
});

test("montar duas vezes dá os mesmos bytes", () => {
  assert.deepEqual(buildChatSkill(), buildChatSkill());
});
