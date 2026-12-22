---
description: Monta o plano para criar um site ou app sozinho, sem saber programar - o que usar em cada parte (onde construir, banco e login, pagamento com Pix, automação, hospedagem, domínio, analytics), quanto custa por mês com preços conferidos na fonte oficial, o roteiro com pedidos prontos e o checklist jurídico (LGPD e Código de Defesa do Consumidor). Também lê um site de referência ("quero um site igual a este") e explica do que ele é feito. Use quando a pessoa quer criar um site, loja, landing page, agendamento, curso ou SaaS, pergunta que ferramenta usar ou quanto custa, manda o link de um site que admira, pergunta as opções de uma área ("como receber por Pix no site?"), ou roda /site-builder:site.
argument-hint: "[link | página.html | área | descrição do site]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/site.mjs" *), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/site.mjs" *), Read, Grep, Glob, Edit(./.site/**)
---

# Plano para criar o site sozinho

Antes de escrever qualquer coisa, leia `${CLAUDE_PLUGIN_ROOT}/references/writing-rules.md` e `${CLAUDE_PLUGIN_ROOT}/references/area-index.md`. Abra os arquivos do plugin com a ferramenta Read, um por chamada, nunca com comandos de shell como `cat`.

Os fatos sobre ferramentas (preço, plano, limite, taxa) vêm só de `${CLAUDE_PLUGIN_ROOT}/references/options/`. O seu trabalho é entender o caso da pessoa, escolher entre essas opções e explicar. Nunca invente um preço.

## 0. O que a pessoa pediu

Olhe `$ARGUMENTS` e a mensagem da pessoa:

- **Um link** (começa com `http`, ou é um endereço como `loja.com.br`): modo **site de referência**, seção 2.
- **Um arquivo `.html` que existe** na pasta: também modo site de referência, a partir da página salva (seção 2).
- **Uma palavra que bate com uma área** do índice (id, nome ou sinônimo): modo **área**, seção 3.
- **Vazio, ou uma descrição do site** ("quero vender bolo pelo Instagram"): modo **entrevista**, seção 1. Aproveite tudo o que a descrição já responde.

O plugin só escreve dentro de `./.site/`. Não crie o site, não instale nada e não mexa em outros arquivos: o plano diz como fazer, e a pessoa decide quando.

## 1. Entrevista

Leia `${CLAUDE_PLUGIN_ROOT}/references/interview.md` e siga as regras dele: uma pergunta por vez, opções numeradas, pule o que já foi respondido, use o padrão quando a pessoa não souber e anote o que assumiu. Com as respostas, vá para a seção 4.

## 2. Site de referência

"Igual" quer dizer o mesmo tipo de site, não uma cópia: oriente a estrutura e as ferramentas, nunca copie visual, textos ou marca. Diga isso numa frase.

Rode exatamente um destes comandos, sozinho (sem `;`, `&&`, pipes, `cd` ou `mkdir`; o plugin libera só o comando simples):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/site.mjs" fetch "<link>" --probe --out ".site/reference.json"
```

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/site.mjs" analyze --html "<arquivo.html>" --out ".site/reference.json"
```

No segundo, acrescente `--headers "<pasta>/headers.json"` se esse arquivo existir na mesma pasta do HTML.

O `fetch` faz um GET na página pública (15 segundos, até 2 MB). O `--probe` confere depois só o status de até 6 endereços do mesmo site (sitemaps, robots.txt, RSS e links do menu), sem ler o conteúdo, sem sair do domínio e sem testar caminhos como `/admin`.

**Se o `fetch` falhar**, mostre o erro em uma frase e use o primeiro caminho que a sessão permitir, nesta ordem:

1. **Navegador** (ferramenta que abre a página e roda código nela): leia `${CLAUDE_PLUGIN_ROOT}/references/browser-fallback.md` e siga o plano B.
2. **Leitor de páginas** (ferramenta que devolve só o texto da página, não o HTML, como o WebFetch): faça uma leitura rápida, com tipo de site, seções, menu, contato, e login e pagamento visíveis. Diga que o script não rodou e, em uma frase, o que fica de fora: hospedagem, idiomas, sitemap, dados estruturados, imagem de compartilhamento e as deduções que dependem deles. Na mesma resposta, ofereça a análise mais completa: salvar a página no navegador (Ctrl+S, "Página da Web, somente HTML") e passar o `.html`. Avise que a hospedagem costuma continuar de fora, porque aparece nos cabeçalhos do servidor, que o arquivo não traz. Não reconstrua o HTML a partir do texto para rodar o `analyze`. Se a pessoa preferir não passar o arquivo, siga com a leitura rápida.
3. **Nenhum dos dois:** ofereça duas saídas: salvar a página do mesmo jeito e passar o `.html`, ou seguir pela entrevista.

Quando o `.html` chegar e você souber o link, acrescente `--url "<link>"` ao `analyze`.

Leia `.site/reference.json` (na leitura rápida ele não existe: use o que o leitor devolveu) e responda em 3 partes:

1. **O que é este site:** tipo de site, seções (pelos títulos) e tecnologias detectadas, cada uma com a prova curta (o cabeçalho, a URL ou o trecho). Mostre os `warnings` do relatório com suas palavras.
2. **Os termos na prática:** ligue o que foi visto aos termos ("tem login → autenticação; aceita cartão → pagamento e webhook"). O que não aparece de fora (back-end, banco, regras de negócio, como publicam) é dedução: escreva "dedução". Cada item de `deductions` do relatório entra assim, com "(dedução)" ao lado e o `because` resumido; nunca o misture com o que foi detectado.
3. **Seu roteiro:** o plano completo da seção 4, com o tipo de site tirado do relatório. A stack recomendada é a melhor para iniciante, que pode ser diferente da do site lido (se ele usa algo caro ou difícil, diga por que trocou).

Antes do plano, pergunte só o que o relatório não responde e muda a stack: CNPJ, orçamento e experiência (perguntas 6, 7 e 8 da entrevista), uma de cada vez. Se a mensagem já trouxer essas respostas, não pergunte. Pergunte e espere a resposta: o padrão só vale quando a pessoa não souber ou não quiser responder. Estar no Claude Code não responde nada: não prova experiência nem que a pessoa já paga o Claude.

## 3. Uma área (`/site-builder:site <área>`)

Abra só o arquivo da área. Mostre uma tabela com as opções (nome, para quem, preço, dificuldade, conferido em) e, abaixo, os avisos **Atenção:**. Termine com uma linha: qual escolher em cada caso comum, e que `/site-builder:site` monta o plano completo. Não salve arquivo. Para `juridico`, mostre o checklist agrupado como no arquivo, com a base legal de cada item.

## 4. O plano

Leia `${CLAUDE_PLUGIN_ROOT}/references/plan-template.md` e abra os arquivos de opções das áreas que o site usa (de `01-` a `09-`) e o `10-juridico.md`.

### 4a. Escolhas

- Uma escolha por área usada, ligada às respostas: tipo de site, objetivo, pagamento, CNPJ, orçamento e experiência. Áreas que o site não precisa vão para `skipped`, com o motivo.
- Respeite o orçamento com a regra do `interview.md`. Se nenhuma opção cabe, diga isso e mostre o mínimo possível.
- Quem escolhe um construtor que já hospeda (Lovable, Bolt, Framer) não precisa de hospedagem: `skipped`, com esse motivo.
- Jurídico: marque os itens de `10-juridico.md` cujo **Vale para** se aplica. Quem coleta qualquer dado (até um formulário de contato) tem política de privacidade e canal do titular. Quem vende tem os três itens de venda. Cookies, só se o plano usa ferramenta com cookies (Google Analytics, pixel de anúncio).

### 4b. Confira antes de salvar

- cada `option` é um título `###` que existe no arquivo da área, escrito igual;
- cada `alternatives[].option` também é um título `###` de algum arquivo de opções, escrito igual; plano pago da mesma ferramenta, ferramenta fora dos arquivos ou "fazer no código" vão no `why`, nunca em `alternatives`;
- cada número em `price` e cada `monthly` diferente de 0 aparecem no **Preço** daquela opção;
- `checkedAt` e `source` são os da opção;
- cada item de `legal` é um título de `10-juridico.md`;
- a soma de `monthly` cabe no orçamento;
- nenhuma área de 1 a 9 ficou de fora (está em `stack` ou em `skipped`).

### 4c. Salve

Com a ferramenta Write, salve `.site/AAAA-MM-DD-plano.md` e `.site/AAAA-MM-DD-plano.json` (data de hoje; `-2`, `-3` se já existir), como o modelo descreve.

### 4d. Responda no chat

Curto:

1. O que assumiu, se assumiu algo.
2. A stack em uma lista: área, escolha e preço com a data.
3. O custo por mês (mínimo e máximo, reais e dólares separados).
4. O primeiro passo do roteiro, com o pedido pronto.
5. O caminho do plano completo.
6. Se existir `.git` na pasta e `.site/` não estiver no `.gitignore` (procure com Grep): pergunte se pode acrescentar `.site/` ao `.gitignore`. Só edite depois de a pessoa dizer sim, acrescentando uma linha no fim.
7. O rodapé fixo.
