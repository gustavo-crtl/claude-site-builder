---
name: site-builder
description: Use antes de criar um site, loja ou app e quando mandarem um link ("quero um site igual a este"). Lê o site e monta o plano com ferramentas, preços conferidos, roteiro e checklist jurídico.
---

# Plano para criar o site sozinho (versão do chat)

Esta é a versão para o chat do Claude do plugin `site-builder` do Claude Code.
Os arquivos citados abaixo estão na pasta desta skill: `references/` e
`scripts/`. Leia primeiro `references/writing-rules.md` e
`references/area-index.md`.

Os fatos sobre ferramentas (preço, plano, limite, taxa) vêm só de
`references/options/`. O seu trabalho é entender o caso da pessoa, escolher
entre essas opções e explicar. Nunca invente um preço.

## 0. O que a pessoa pediu

- **Um link** (começa com `http`, ou é um endereço como `loja.com.br`), ou um
  **arquivo `.html` anexado**: modo **site de referência**, seção 2.
- **Uma palavra que bate com uma área** do índice (id, nome ou sinônimo): modo
  **área**, seção 3.
- **Nada, ou uma descrição do site** ("quero vender bolo pelo Instagram"):
  modo **entrevista**, seção 1. Aproveite tudo o que a descrição já responde.

Você não vê o computador da pessoa. Não crie o site, nem como artefato ou
arquivo HTML, e não prometa instalar nada: o plano diz como fazer, e a pessoa
decide quando. "Quero um site igual a este" também é pedido de plano. Se depois
do plano a pessoa pedir a construção, siga a seção 5.

## 1. Entrevista

Siga `references/interview.md`: uma pergunta por vez, opções numeradas, pule
o que já foi respondido, use o padrão quando a pessoa não souber e anote o que
assumiu. Com as respostas, vá para a seção 4.

## 2. Site de referência

"Igual" quer dizer o mesmo tipo de site, não uma cópia: oriente a estrutura e
as ferramentas, nunca copie visual, textos ou marca. Diga isso numa frase.

Se `node --version` funciona (Node 18 ou mais novo), rode a partir da pasta
desta skill:

```bash
node scripts/site.mjs fetch "<link>" --probe --out "<pasta de trabalho>/reference.json"
```

ou, com o `.html` anexado:

```bash
node scripts/site.mjs analyze --html "<arquivo.html>" --out "<pasta de trabalho>/reference.json"
```

O `fetch` faz um GET na página pública; o `--probe` confere depois só o
status de até 6 endereços do mesmo site (sitemaps, robots.txt, RSS e links do
menu), sem ler o conteúdo e sem sair do domínio. No chat, a internet do
ambiente de código costuma ser limitada, e o `fetch` pode falhar.

**Se o `fetch` falhar**, use o primeiro caminho que a conversa permitir, nesta
ordem:

1. **Navegador** (ferramenta que abre a página e roda código nela): leia
   `references/browser-fallback.md` e siga o plano B.
2. **Leitor de páginas** (ferramenta que devolve só o texto da página, não o
   HTML): faça uma leitura rápida, com tipo de site, seções, menu, contato, e
   login e pagamento visíveis. Diga que o script não rodou e, em uma frase, o
   que fica de fora: hospedagem, idiomas, sitemap, dados estruturados, imagem
   de compartilhamento e as deduções que dependem deles. Na mesma resposta,
   ofereça a análise mais completa: salvar a página no navegador (Ctrl+S,
   "Página da Web, somente HTML") e anexar o `.html`. Avise que a hospedagem
   costuma continuar de fora, porque aparece nos cabeçalhos do servidor, que o
   arquivo não traz. Não reconstrua o HTML a partir do texto para rodar o
   `analyze`. Se a pessoa preferir não anexar, siga com a leitura rápida.
3. **Nenhum dos dois:** diga isso em uma frase e ofereça duas saídas: salvar a
   página do mesmo jeito e anexar o `.html`, ou seguir pela entrevista.

Quando o `.html` chegar e você souber o link, acrescente `--url "<link>"` ao
`analyze`.

Sem Node, leia o HTML você mesmo e diga que a leitura completa, com os
cabeçalhos do servidor, precisa do plugin no Claude Code.

Com o relatório (ou a leitura rápida), responda em 3 partes:

1. **O que é este site:** tipo de site, seções (pelos títulos) e tecnologias
   detectadas, cada uma com a prova curta. Mostre os `warnings` com suas
   palavras.
2. **Os termos na prática:** ligue o que foi visto aos termos ("tem login →
   autenticação; aceita cartão → pagamento e webhook"). O que não aparece de
   fora (back-end, banco, regras de negócio) é dedução: escreva "dedução".
   Cada item de `deductions` do relatório entra assim, com "(dedução)" ao lado
   e o `because` resumido; nunca o misture com o que foi detectado.
3. **Seu roteiro:** o plano da seção 4, com o tipo de site tirado do
   relatório. A stack recomendada é a melhor para iniciante, que pode ser
   diferente da do site lido; se trocou, diga por quê.

Antes do plano, pergunte só o que o relatório não responde e muda a stack:
CNPJ, orçamento e experiência (perguntas 6, 7 e 8 da entrevista), uma de cada
vez. Se a mensagem já trouxer essas respostas, não pergunte. Pergunte e espere
a resposta: o padrão só vale quando a pessoa não souber ou não quiser responder.
Estar no Claude Code não responde nada: não prova experiência nem que a pessoa
já paga o Claude.

## 3. Uma área

Abra só o arquivo da área. Mostre uma tabela com as opções (nome, para quem,
preço, dificuldade, conferido em) e, abaixo, os avisos **Atenção:**. Termine
com uma linha: qual escolher em cada caso comum, e que pedir "monte meu plano"
gera o plano completo. Para `juridico`, mostre o checklist agrupado como no
arquivo, com a base legal de cada item.

## 4. O plano

Leia `references/plan-template.md`, os arquivos de opções das áreas que o site
usa (de `01-` a `09-`) e `references/options/10-juridico.md`.

- Uma escolha por área usada, ligada às respostas. Áreas que o site não
  precisa ficam em "Áreas que este site não precisa", com o motivo.
- Respeite o orçamento com a regra do `interview.md`. Se nenhuma opção cabe,
  diga isso e mostre o mínimo possível.
- Quem escolhe um construtor que já hospeda (Lovable, Bolt, Framer) não
  precisa de hospedagem.
- Jurídico: os itens de `10-juridico.md` cujo **Vale para** se aplica. Quem
  coleta qualquer dado tem política de privacidade e canal do titular. Quem
  vende tem os três itens de venda. Cookies, só com ferramenta que usa cookies.

Confira antes de entregar:

- cada opção e cada alternativa é um título `###` dos arquivos de opções,
  escrito igual; plano pago da mesma ferramenta ou ferramenta fora dos arquivos
  vão no "por quê", nunca como alternativa;
- cada número de preço aparece no **Preço** daquela opção, com a data da
  conferência e o link;
- a soma por mês cabe no orçamento;
- nenhuma área de 1 a 9 ficou de fora.

Entregue o plano no formato `.md` do modelo. Se a criação de arquivos estiver
ligada, crie também o arquivo `AAAA-MM-DD-plano.md` para a pessoa baixar. O
arquivo `.json` do modelo é só do plugin; aqui ele não é necessário.

Na seção "Palavras deste plano", troque o comando `/dev-explained:explain`
pelo link do glossário que está no modelo: os comandos de plugin não funcionam
no chat. O mesmo vale para `/app-safety:safety`: diga que ele roda no Claude
Code.

## 5. Do plano ao site

O chat monta o plano, mas não cria os arquivos do site. Antes do rodapé, no
arquivo do plano e também na resposta do chat (muita gente só lê a resposta),
escreva a seção "Para construir", curta, conforme a escolha da área "Onde
construir":

- **Claude Code:** a construção é feita na aba **Code** do Claude Desktop (ou
  no Claude Code do terminal). Em 4 passos: baixe este plano; crie uma pasta
  para o site e coloque o plano nela; abra a pasta na aba Code; peça "Leia o
  plano e faça o passo 1", um passo de cada vez. Diga que lá dá para instalar
  o plugin `site-builder` e os outros dois da série (`dev-explained` e
  `app-safety`), com o link do README.
- **Construtor sem código (Lovable, Bolt, Framer etc.):** a construção é feita
  no próprio construtor, seguindo o roteiro. Uma linha só: quem quiser
  construir com código pode pedir "refaça o plano com o Claude Code" (que pede
  o plano Pro).

O link do README é https://github.com/gustavo-crtl/claude-site-builder.

Termine com o rodapé fixo das regras de escrita.
