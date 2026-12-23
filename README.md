# claude-site-builder

> **Projeto independente, sem vínculo com a Anthropic nem com as empresas citadas.** Os preços mudam: confira no link de cada opção antes de assinar. O checklist jurídico não substitui um advogado nem um contador.

Quer criar seu site sozinho? O que usar em cada parte, quanto custa e o passo a passo, da ideia ao jurídico.

`site-builder` é um plugin do Claude Code para quem quer criar um site ou app sem saber programar. Você responde uma entrevista curta, ou manda o link de um site que admira, e recebe um plano com:

- **a stack recomendada:** uma escolha por área, com o porquê ligado ao seu caso e as alternativas;
- **o custo por mês:** com preços copiados da página oficial de cada ferramenta, com o link e a data da conferência;
- **o roteiro:** de 5 a 9 passos, cada um com um pedido pronto para colar no Claude;
- **o checklist jurídico:** LGPD (Lei Geral de Proteção de Dados), Decreto 7.962/2013 e o Código de Defesa do Consumidor, com a lei e o link oficial de cada item.

![site-builder montando o plano de uma confeitaria no Claude Code](docs/demo.gif)

**Estado: v0.3.** A skill, o script do site de referência e as opções de 10 áreas funcionam. O que mudou em cada versão está em [Versões](#versões). A avaliação está na seção [Resultados](#resultados).

## As 10 áreas

| # | Área | Opções conferidas em 2026-12-14 |
|---|------|---------------------------------|
| 1 | Ideia e validação | Claude (plano Free), Tally, Figma (plano Starter) |
| 2 | Onde construir | Claude Code (no plano Pro), Lovable, Bolt |
| 3 | Banco de dados e login | Supabase, Firebase |
| 4 | Pagamento | Mercado Pago, Asaas, Stripe, InfinitePay, Hotmart, Kiwify |
| 5 | Automação | Make, Zapier, n8n |
| 6 | Visual e landing page | Framer, Figma, construtor com IA |
| 7 | Hospedagem | Cloudflare, Vercel, Netlify, Hostinger (WordPress), GitHub Pages |
| 8 | Domínio e e-mail | Registro.br, Cloudflare Registrar, Porkbun, Cloudflare Email Routing, Google Workspace, Zoho Mail |
| 9 | Analytics | Cloudflare Web Analytics, Plausible, Google Analytics 4 |
| 10 | Jurídico | 8 itens: privacidade, consentimento, canal do titular, encarregado, cookies, identificação do vendedor, atendimento, direito de arrependimento |

Cada opção tem o que é, para quem serve, preço, prós, contras, dificuldade, o link da página de preços e a data em que foi conferida. Quando a própria página se contradiz, a opção traz um aviso **Atenção**, que o plano repete. Nenhum link é de afiliado.

## Instalar

### Claude Code (terminal, VS Code ou aba Code do Claude Desktop)

```text
/plugin marketplace add gustavo-crtl/claude-site-builder
/plugin install site-builder@claude-site-builder
```

No Claude Desktop, abra a aba **Code**, escolha a pasta do projeto e digite as duas linhas acima na caixa de mensagem. Depois disso, os plugins instalados aparecem em **+ > Plugins**. Precisa do Node 18 ou mais novo para ler o site de referência.

### Chat do Claude (claude.ai ou aba Chat do Claude Desktop)

1. Baixe o `site-builder-chat-skill.zip` na [última release](https://github.com/gustavo-crtl/claude-site-builder/releases/latest).
2. Ligue a execução de código e a criação de arquivos nas configurações, em Capacidades (**Settings > Capabilities > Code execution and file creation**, com a interface em inglês).
3. Envie o ZIP em **Plugins > Add > Upload plugin** (em algumas contas, **Customize > Skills > + > Upload a skill**).

No chat, a internet do ambiente de código costuma ser limitada, e o script pode não abrir o link do site de referência. Nesse caso, o que a skill consegue ler depende das ferramentas da conversa:

- **Com navegador:** ela abre a página e faz a análise completa.
- **Só com um leitor de páginas (que devolve o texto):** ela faz uma leitura rápida, diz o que ficou de fora e pede o `.html` para uma análise mais completa.
- **Sem nenhum dos dois:** ela pede o `.html` ou segue pela entrevista.

Para mandar o `.html`, abra o site no navegador, use Ctrl+S, escolha "Página da Web, somente HTML" e anexe o arquivo na conversa, junto com o link.

### Do plano no chat ao site no Claude Desktop

O chat monta o plano, mas não cria os arquivos do site. Se o plano recomendar o Claude Code em "Onde construir":

1. Baixe o plano (`AAAA-MM-DD-plano.md`) no chat.
2. Crie uma pasta para o site e coloque o plano nela.
3. Abra essa pasta na aba **Code** do Claude Desktop.
4. Peça "Leia o plano e faça o passo 1", um passo de cada vez. Cada passo já traz um pedido pronto para colar.

Se o plano recomendar um construtor sem código (Lovable, Bolt ou Framer), a construção é feita nele. Para construir com código, peça no chat "refaça o plano com o Claude Code" (ele pede o plano Pro).

## Usar

```text
/site-builder:site                                  entrevista curta e plano
/site-builder:site quero vender bolo por encomenda   a descrição já responde parte da entrevista
/site-builder:site https://site-que-eu-admiro.com.br site de referência
/site-builder:site pagamento                         as opções de uma área, em tabela
```

Também dá para só perguntar: "quanto custa um site para a minha loja?" ou "como recebo por Pix no site?".

- **Entrevista:** até 8 perguntas, uma por vez, com opções numeradas: tipo de site, objetivo, login, pagamento, dados dos clientes, CNPJ, orçamento e experiência. O que você não souber vira um padrão, e o plano diz o que foi assumido.
- **Orçamento:** com R$ 0, só opções grátis. Até R$ 50 por mês, no máximo uma assinatura de até US$ 10. Até R$ 200, até US$ 30 no total. Acima disso, a mais barata que resolve.
- **Plano:** salvo em `.site/AAAA-MM-DD-plano.md` (e um `.json` para conferência). Ele não cria o site, não instala nada e não mexe nos seus arquivos.
- **Palavras:** o plano explica de 3 a 6 termos (deploy, banco de dados, webhook...) e aponta para o [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained), que explica as 21 palavras com o seu próprio projeto.
- **Antes de lançar:** quem tem o código pode rodar o [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), que procura falhas de segurança comuns.

Os comandos de plugin têm prefixo: digitar só `/site` não carrega esta skill.

### Exemplo de plano

Trecho do plano de uma rodada de avaliação, para uma confeitaria fictícia de Belo Horizonte, com MEI e até R$ 50 por mês:

| Área | Escolha | Preço (conferido em 2026-12-14) |
|------|---------|---------------------------------|
| Visual e landing page | Framer | Basic a US$ 10 por mês no plano anual, com domínio próprio |
| Ideia e validação | Tally (formulário de encomenda) | Grátis |
| Pagamento | Mercado Pago (Checkout Pro) | Sem mensalidade; Pix 0,99% |
| Domínio e e-mail | Registro.br e Cloudflare Email Routing | R$ 40,00 por ano; e-mail grátis |
| Analytics | Cloudflare Web Analytics | Grátis, sem cookies |

Custo: R$ 0 + US$ 10 por mês e R$ 40,00 por ano. Banco de dados, automação e hospedagem ficaram de fora, cada um com o motivo. O plano traz ainda 8 passos com pedidos prontos e 6 itens jurídicos. O direito de arrependimento vem com o alerta de que bolo sob encomenda é perecível e o caso pede um advogado.

## Site de referência

"Quero um site igual a este" quer dizer o mesmo tipo de site, não uma cópia: a skill orienta a estrutura e as ferramentas, e nunca copia visual, textos nem marca. A resposta tem 3 partes: o que é o site (com a prova de cada tecnologia), os termos na prática e o seu roteiro. O que não aparece de fora (back-end, banco, regras de negócio) vem marcado como **dedução**.

```bash
# Lê uma página pública (um único GET), confere o status de até 6 endereços do mesmo site e grava o relatório
node plugins/site-builder/scripts/site.mjs fetch exemplo.com.br --probe --out .site/reference.json

# Mesmo relatório a partir de um HTML salvo, sem internet
node plugins/site-builder/scripts/site.mjs analyze --html pagina.html --headers cabecalhos.json --url https://exemplo.com.br/

# HTML copiado do navegador depois de a página carregar (plano B da skill)
node plugins/site-builder/scripts/site.mjs analyze --html .site/page.html --headers .site/headers.json --url https://exemplo.com.br/ --browser
```

O que o script faz e o que não faz:

- Lê só a página que você indicou: um GET, até 2 MB, 15 segundos e no máximo 5 redirecionamentos. Não baixa imagens nem scripts.
- Com `--probe`, confere só o status de até 6 endereços do mesmo site: `/sitemap.xml`, `/sitemap-index.xml`, `/robots.txt`, `/rss.xml`, links do menu e `/feed`. Não lê o conteúdo e não segue para outro domínio.
- Recusa `localhost`, IPs de rede interna e endereços de metadados da nuvem, inclusive quando um domínio aponta para eles.
- Não envia cookies nem dados seus. O User-Agent é genérico (`site-builder/0.3`). Cookies da resposta aparecem só com o nome, sem o valor.
- Detecta framework ou construtor de sites, hospedagem, serviços de back-end visíveis, pagamento, login, analytics, seções da página, SEO (idiomas, RSS, sitemap, dados estruturados e imagem de compartilhamento) e links jurídicos: 67 regras em 9 categorias, cada achado com a prova (URL, cabeçalho, trecho do HTML ou status do probe).
- Separa as deduções do que foi visto, no campo `deductions`, cada uma com o porquê. Exemplos: Astro com cabeçalho da Cloudflare dá "provavelmente Cloudflare Pages ou Workers"; e-mail no domínio do site dá "serviço de e-mail não visível de fora".
- Só trata Pix como pagamento se a página também mostrar carrinho, loja pronta ou serviço de pagamento. Pix apenas citado no texto vira aviso. Título ligado a um post do blog não conta como seção da página.
- Não procura falhas e não testa caminhos como `/admin`.

Se o `fetch` falhar (comum no chat do Claude), a skill usa o primeiro caminho disponível:

| Caminho | O que dá para ver | O que fica de fora |
|---------|-------------------|--------------------|
| 1. Navegador na sessão: copia o HTML e os cabeçalhos e roda o `analyze --browser` | O mesmo que o `fetch`, com o aviso de que o HTML foi lido depois de a página carregar | Nada do relatório, se os cabeçalhos vierem |
| 2. Leitor de páginas (só texto): leitura rápida, sem o script | Tipo de site, seções, menu, contato, login e pagamento visíveis | Hospedagem, idiomas, sitemap, dados estruturados, imagem de compartilhamento e as deduções que dependem deles |
| 3. `.html` salvo por você (Ctrl+S): roda o `analyze` | Framework, seções, SEO e o que mais estiver no HTML | Em geral, a hospedagem, que aparece nos cabeçalhos do servidor |

## Preços e datas

Os arquivos ficam em `plugins/site-builder/references/options/`, um por área, no formato descrito em `00-formato.md`. A skill só cita preço que está nesses arquivos; se a ferramenta não está lá, ela diz que não tem o preço conferido.

Preço muda. Para ver o que foi conferido há mais de 90 dias:

```bash
npm run check-dates
# ou, simulando outra data
node plugins/site-builder/scripts/check-dates.mjs --today 2027-06-01 --days 90
```

O script sai com erro se alguma opção estiver sem preço, sem link https ou sem data. Quando um preço passa de 90 dias, a skill avisa no plano que ele pode ter mudado.

## Resultados

A skill roda sem interface (`claude -p`) numa pasta nova, e o plano salvo é conferido por `tests/eval/compare.mjs`. Uma rodada passa quando:

- toda opção e toda alternativa existem nos arquivos de opções, com o nome exato;
- todo número de preço está no campo Preço da opção, com a data e o link certos;
- as áreas de 1 a 9 aparecem todas, cada uma na stack ou entre as puladas;
- os itens jurídicos e os termos existem, e o `.md` tem o rodapé;
- no perfil, as escolhas estão entre as aceitas, o custo cabe no orçamento e os itens jurídicos obrigatórios estão lá;
- na página, o plano cita exatamente o que o script detectou.

| Caso | O que é | Rodadas que passaram |
|------|---------|----------------------|
| Perfil `confeitaria-pix` | loja de bolos com Pix, MEI, até R$ 50 | 3 de 3 |
| Perfil `landing-curso` | curso na Hotmart ou Kiwify, sem CNPJ, até R$ 200 | 3 de 3 |
| Perfil `agendamento-pilates` | agendamento com login e lembrete, até R$ 200 | 3 de 3 |
| Perfil `saas-orcamentos` | SaaS com assinatura, já usa Claude Code | 4 de 5 |
| Perfil `portfolio-designer` | portfólio sem venda, R$ 0 | 3 de 3 |
| Página `shopify-confeitaria` | loja Shopify com Pix | 4 de 5 |
| Página `framer-curso` | landing no Framer com Hotmart e sem links jurídicos | 4 de 5 |
| Página `nextjs-saas` | SaaS em Next.js na Vercel com Stripe e Supabase | 3 de 3 |
| Página `wordpress-contabilidade` | site de serviços em WordPress na Hostinger | 4 de 5 |
| Página `astro-portfolio` | portfólio em Astro na Cloudflare | 3 de 3 |
| Página `lovable-app` | app do Lovable montado pelo JavaScript | 3 de 3 |
| Página `astro-cloudflare-bilingue` | site em Astro na Cloudflare, em dois idiomas, com RSS, JSON-LD e deduções | só o gabarito do script (v0.2) |

As 4 rodadas que falharam tinham o mesmo erro: uma alternativa fora dos arquivos de opções ("Tally (Pro)", "WhatsApp", "Gmail pessoal", "Envio pelo próprio código"). Depois que a regra ficou explícita na skill, os 4 casos passaram nas 8 rodadas seguintes. Cada rodada levou de 85 a 155 segundos. As rodadas são da v0.1; a página nova da v0.2 tem só o gabarito do script, conferido pelo `npm test`.

As páginas de exemplo em `examples/pages/` usam marcas e domínios fictícios (`.example`).

## Desenvolvimento

Node 18 ou mais novo, sem dependências.

```bash
npm test                                        # node:test
npm run check-dates                             # preços com mais de 90 dias
npm run chat-skill                              # monta dist/site-builder-chat-skill.zip
node tests/eval/run.mjs profile confeitaria-pix --round 1        # uma rodada sem interface
node tests/eval/run.mjs page wordpress-contabilidade --round 1
node tests/eval/compare.mjs .site/AAAA-MM-DD-plano.json --profile examples/profiles/confeitaria-pix/expected.json
```

As rodadas usam o login do Claude Code do computador, ou seja, os limites do seu plano, e não fazem parte do `npm test`. Rode no máximo 2 ao mesmo tempo.

## Parte de uma série

Três plugins do Claude Code para quem cria com IA, um para cada momento:

| Momento | Plugin | Pergunta |
|---|---|---|
| Antes de começar | claude-site-builder (este) | O que usar em cada parte e quanto custa? |
| Durante | [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) | O que é isso que a IA criou no meu projeto? |
| Antes de lançar | [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety) | Tem alguma brecha que vai me dar problema? |

Dá para instalar os três de uma lista só: veja os comandos na [página da série](https://gustavojuvencio.com/serie/) ou no repositório [claude-plugins](https://github.com/gustavo-crtl/claude-plugins).

## English

**Want to build your own site? What to use for each part, what it costs, and the step by step, from the idea to the legal checklist.**

`site-builder` is a Claude Code plugin for people in Brazil who want to build a site or app without coding. Answer a short interview, or send the link of a site you like, and it writes a plan: the recommended stack (one choice per area, with alternatives), the monthly cost with prices copied from each tool's official pricing page (link and date), a 5 to 9 step roadmap with ready requests to paste into Claude, and a legal checklist based on Brazilian law (LGPD, Decree 7,962/2013 and the Consumer Protection Code). Prices are in reais and dollars, and payments include Pix.

Install with `/plugin marketplace add gustavo-crtl/claude-site-builder` and `/plugin install site-builder@claude-site-builder`, then run `/site-builder:site`. The reference-site script makes a single GET to the public page, optionally checks only the status of up to 6 addresses on the same site, and refuses internal addresses. If the fetch fails, the skill reads the page in a browser when the session has one; with only a text page reader, it does a quick read, says what is missing and asks for the saved `.html`. The plugin is written in Portuguese.

Independent project, not affiliated with Anthropic or with the companies listed. Not legal or accounting advice.

### Part of a series

Three Claude Code plugins for people building with AI, one for each moment:

| Moment | Plugin | Question |
|---|---|---|
| Before you start | claude-site-builder (this one) | What should I use for each part, and what does it cost? |
| While you build | [claude-dev-explained](https://github.com/gustavo-crtl/claude-dev-explained) | What is this thing the AI created in my project? |
| Before you launch | [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety) | Is there a gap that will get me in trouble? |

You can install all three from a single list: the commands are on the [series page](https://gustavojuvencio.com/en/series/) and in the [claude-plugins](https://github.com/gustavo-crtl/claude-plugins) repository.

## Versões

- **0.3.0 (2026-12-21):** quando o `fetch` falha e não há navegador, a skill usa um leitor de páginas para uma leitura rápida, diz o que fica de fora e pede o `.html`. Pix só citado no texto não conta mais como pagamento, e título de post não conta mais como seção da página. No chat, a descrição da skill passou a citar o pedido com link ("quero um site igual a este"). A skill não assume mais experiência nem que a pessoa já paga o Claude: pergunta antes.
- **0.2.0 (2026-12-14):** site de referência mais completo. Plano B pelo navegador quando o `fetch` falha (`analyze --browser`); `--probe` com o status de até 6 endereços do mesmo site; detecções de idiomas, RSS, sitemap, JSON-LD, `og:image`, contato só por link e cache da Cloudflare; campo `deductions` separado do que foi visto; página de exemplo `astro-cloudflare-bilingue`.
- **0.1.1 (2026-12-14):** o plano feito no chat explica como levar o plano para a aba Code do Claude Desktop.
- **0.1.0 (2026-12-14):** primeira versão.

## Licença

MIT.
